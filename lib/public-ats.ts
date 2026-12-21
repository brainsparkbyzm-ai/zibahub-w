export type PublicAtsProvider = "greenhouse" | "lever" | "ashby";
export type PublicAtsCountry = "United States" | "Canada" | "United Kingdom" | "Germany" | "France" | "Australia" | "New Zealand";
export type PublicAtsBoard = { provider: PublicAtsProvider; board: string; company: string; country: PublicAtsCountry; rightsReference: string; region?: "global" | "eu" };
export type PublicAtsJob = {
  id: string; title: string; company: string; country: PublicAtsCountry;
  city: string | null; region: string | null; location: string;
  locationType: "REMOTE" | "HYBRID" | "ON_SITE"; description: string;
  sourceUrl: string; applyUrl: string; postedAt: Date; expiresAt: Date;
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "APPRENTICESHIP" | "TEMPORARY" | "SEASONAL";
  salaryText: string | null;
};
export type ParsedPublicAtsBoardConfig = { boards: PublicAtsBoard[]; errors: string[] };
export type ParsedPublicAtsResponse = { jobs: PublicAtsJob[]; fetched: number; rejected: number; errors: string[] };

const COUNTRIES: Record<PublicAtsCountry, { currency: string; aliases: string[] }> = {
  "United States": { currency: "USD", aliases: ["united states", "united states of america", "usa", "us"] },
  Canada: { currency: "CAD", aliases: ["canada", "ca"] },
  "United Kingdom": { currency: "GBP", aliases: ["united kingdom", "great britain", "uk", "gb", "england", "scotland", "wales", "northern ireland"] },
  Germany: { currency: "EUR", aliases: ["germany", "deutschland", "de"] },
  France: { currency: "EUR", aliases: ["france", "fr"] },
  Australia: { currency: "AUD", aliases: ["australia", "au"] },
  "New Zealand": { currency: "NZD", aliases: ["new zealand", "nz"] },
};
const COUNTRY_NAMES = Object.keys(COUNTRIES) as PublicAtsCountry[];
const MAX_CONFIG_BYTES = 24_000;
const MAX_BOARDS = 40;
const MAX_POSTINGS_PER_BOARD = 500;
const MAX_DESCRIPTION_CHARS = 30_000;
const MIN_DESCRIPTION_CHARS = 120;
const MAX_JOB_AGE_DAYS = 45;
type R = Record<string, unknown>;

function rec(value: unknown): R | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as R : null;
}
function txt(value: unknown, max = 20_000): string {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : "";
}
function idText(value: unknown, max = 160): string {
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) return String(value).slice(0, max);
  return txt(value, max);
}
function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password || url.port) return null;
    return url.toString();
  } catch { return null; }
}
function decodeDescriptionEntities(value: string): string {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => {
      const point = Number.parseInt(code, 16);
      return Number.isFinite(point) && point <= 0x10ffff ? String.fromCodePoint(point) : " ";
    })
    .replace(/&#(\d+);/g, (_match, code: string) => {
      const point = Number(code);
      return Number.isFinite(point) && point <= 0x10ffff ? String.fromCodePoint(point) : " ";
    });
}

function cleanDescription(value: unknown): string {
  if (typeof value !== "string") return "";
  let decoded = value.slice(0, MAX_DESCRIPTION_CHARS * 2);
  // Greenhouse may encode its already-escaped job-board HTML a second time.
  decoded = decodeDescriptionEntities(decodeDescriptionEntities(decoded));
  return decoded
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_DESCRIPTION_CHARS);
}
function explicitCountryMatches(value: string, expected: PublicAtsCountry): boolean {
  const normalized = value.trim().toLowerCase().replace(/[._-]+/g, " ");
  if (!normalized) return true;
  const match = COUNTRY_NAMES.find((country) => COUNTRIES[country].aliases.includes(normalized));
  return !match || match === expected;
}
function locationCountryMatches(value: string, expected: PublicAtsCountry): boolean {
  const normalized = value.toLowerCase();
  return COUNTRY_NAMES.every((country) =>
    country === expected || !COUNTRIES[country].aliases.some((alias) => alias.length > 2 && normalized.includes(alias)),
  );
}
function dateValue(value: unknown): Date | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value < 1_000_000_000_000 ? value * 1000 : value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string" && value.trim()) {
    const date = new Date(value.slice(0, 80));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}
function employment(value: string, title: string): PublicAtsJob["employmentType"] {
  const textValue = `${value} ${title}`.toLowerCase();
  if (/apprentice|apprenticeship|ausbildung|apprentissage/.test(textValue)) return "APPRENTICESHIP";
  if (/part[ -]?time/.test(textValue)) return "PART_TIME";
  if (/contract|contractor|fixed[ -]?term/.test(textValue)) return "CONTRACT";
  if (/temporary|temp(?!erature)/.test(textValue)) return "TEMPORARY";
  if (/seasonal/.test(textValue)) return "SEASONAL";
  return "FULL_TIME";
}
function workplace(value: string, remote = false): PublicAtsJob["locationType"] {
  if (remote || /remote|telecommut/i.test(value)) return "REMOTE";
  if (/hybrid/i.test(value)) return "HYBRID";
  return "ON_SITE";
}

export function parsePublicAtsBoardConfig(value: string | undefined): ParsedPublicAtsBoardConfig {
  if (!value?.trim()) return { boards: [], errors: [] };
  if (Buffer.byteLength(value, "utf8") > MAX_CONFIG_BYTES) return { boards: [], errors: ["PUBLIC_ATS_JOB_BOARDS exceeds the 24 KB configuration limit."] };
  let decoded: unknown;
  try { decoded = JSON.parse(value); } catch { return { boards: [], errors: ["PUBLIC_ATS_JOB_BOARDS must be valid JSON."] }; }
  if (!Array.isArray(decoded)) return { boards: [], errors: ["PUBLIC_ATS_JOB_BOARDS must be a JSON array."] };
  const errors: string[] = [];
  if (decoded.length > MAX_BOARDS) errors.push(`Only the first ${MAX_BOARDS} board entries are allowed per run.`);
  const boards: PublicAtsBoard[] = [];
  const seen = new Set<string>();
  for (const [index, raw] of decoded.slice(0, MAX_BOARDS).entries()) {
    const item = rec(raw);
    const provider = item?.provider;
    const board = txt(item?.board, 100);
    const company = txt(item?.company, 160);
    const country = item?.country as PublicAtsCountry;
    const rightsReference = httpsUrl(item?.rightsReference);
    const region = item?.region;
    if (!item || !["greenhouse", "lever", "ashby"].includes(String(provider))) {
      errors.push(`Board ${index + 1}: provider must be greenhouse, lever or ashby.`); continue;
    }
    if (!/^[a-z0-9][a-z0-9_.-]{0,99}$/i.test(board) || company.length < 2 || !COUNTRY_NAMES.includes(country) ||
        !rightsReference || (region !== undefined && (provider !== "lever" || (region !== "global" && region !== "eu")))) {
      errors.push(`Board ${index + 1}: board, company, supported country and HTTPS rightsReference are required.`); continue;
    }
    const key = `${provider}:${board.toLowerCase()}:${country}`;
    if (seen.has(key)) { errors.push(`Board ${index + 1}: duplicate board configuration.`); continue; }
    seen.add(key);
    boards.push({ provider: provider as PublicAtsProvider, board, company, country, rightsReference, ...(region === "eu" ? { region: "eu" as const } : {}) });
  }
  return { boards, errors };
}

function rowsFor(config: PublicAtsBoard, payload: unknown): unknown[] {
  if (config.provider === "lever") {
    if (Array.isArray(payload)) return payload;
    const object = rec(payload);
    return Array.isArray(object?.data) ? object.data : [];
  }
  const object = rec(payload);
  return Array.isArray(object?.jobs) ? object.jobs : [];
}
function extract(config: PublicAtsBoard, row: R) {
  let id = "", title = "", description = "", location = "", explicitCountry = "", sourceUrl = "", applyUrl = "";
  let postedAt: Date | null = null, jobType = "", workplaceType = "", remote = false, salaryText: string | null = null, listed = true;
  if (config.provider === "greenhouse") {
    const jobLocation = rec(row.location);
    id = idText(row.id, 160); title = txt(row.title, 160); description = cleanDescription(row.content);
    location = txt(jobLocation?.name, 200); sourceUrl = httpsUrl(row.absolute_url) || ""; applyUrl = sourceUrl;
    postedAt = dateValue(row.first_published || row.updated_at); jobType = txt(row.type, 80);
    workplaceType = txt(row.workplace_type, 80); remote = row.is_remote === true;
    if (row.internal_job_id === null) listed = false;
  } else if (config.provider === "lever") {
    const categories = rec(row.categories), urls = rec(row.urls), salary = rec(row.salaryRange);
    id = idText(row.id, 160); title = txt(row.text, 160); description = cleanDescription(row.descriptionPlain || row.description);
    location = txt(categories?.location, 200); explicitCountry = txt(row.country, 8);
    sourceUrl = httpsUrl(urls?.show || row.hostedUrl) || ""; applyUrl = httpsUrl(urls?.apply || row.applyUrl) || "";
    postedAt = dateValue(row.createdAt); jobType = txt(categories?.commitment, 80);
    workplaceType = txt(row.workplaceType, 80); remote = /remote/i.test(workplaceType);
    if (salary && typeof salary.min === "number" && typeof salary.max === "number") {
      salaryText = `${salary.min} - ${salary.max} ${txt(salary.interval, 40).replace(/-/g, " ")} ${txt(salary.currency, 3)}`.trim();
    } else salaryText = txt(row.salaryDescriptionPlain, 300) || null;
    if (row.state !== undefined && row.state !== "published") listed = false;
    const channels = Array.isArray(row.distributionChannels) ? row.distributionChannels : [];
    if (channels.length && !channels.includes("public")) listed = false;
  } else {
    const address = rec(rec(row.address)?.postalAddress);
    id = idText(row.id || row.jobId || row.jobUrl, 160); title = txt(row.title, 160);
    description = cleanDescription(row.descriptionPlain || row.descriptionHtml);
    location = txt(row.location, 200) || [txt(address?.addressLocality, 100), txt(address?.addressRegion, 100), txt(address?.addressCountry, 100)].filter(Boolean).join(", ");
    explicitCountry = txt(address?.addressCountry, 80);
    sourceUrl = httpsUrl(row.jobUrl) || ""; applyUrl = httpsUrl(row.applyUrl) || "";
    postedAt = dateValue(row.publishedAt); jobType = txt(row.employmentType, 80);
    workplaceType = txt(row.workplaceType, 80); remote = row.isRemote === true; listed = row.isListed === true;
    const compensation = rec(row.compensation);
    salaryText = txt(
      compensation?.scrapeableCompensationSalarySummary ||
      compensation?.compensationTierSummary ||
      row.compensationSummary,
      300,
    ) || null;
  }
  if (!id || !title || !description || !location || !sourceUrl || !applyUrl || !postedAt) return null;
  return { id, title, description, location, explicitCountry, sourceUrl, applyUrl, postedAt, jobType, workplaceType, remote, salaryText, listed };
}

export function parsePublicAtsResponse(config: PublicAtsBoard, payload: unknown, now = new Date()): ParsedPublicAtsResponse {
  const rows = rowsFor(config, payload);
  const jobs: PublicAtsJob[] = [];
  let rejected = 0;
  const rejectionReasons: string[] = [];
  for (const [index, raw] of rows.slice(0, MAX_POSTINGS_PER_BOARD).entries()) {
    const row = rec(raw);
    if (!row) { rejected++; rejectionReasons.push(`row ${index + 1}: invalid object`); continue; }
    const item = extract(config, row);
    if (!item) { rejected++; rejectionReasons.push(`row ${index + 1}: missing required ATS field`); continue; }
    const age = now.getTime() - item.postedAt.getTime();
    const remote = item.remote || workplace(item.workplaceType, item.remote) === "REMOTE" || /remote/i.test(item.location);
    const countryOk = explicitCountryMatches(item.explicitCountry, config.country) && locationCountryMatches(item.location, config.country);
    const reasons = [
      !item.listed ? "not publicly listed" : null,
      !countryOk ? "country mismatch" : null,
      age < -86_400_000 || age > MAX_JOB_AGE_DAYS * 86_400_000 ? "posting outside freshness window" : null,
      !remote && !item.location.trim() ? "missing location" : null,
      item.description.length < MIN_DESCRIPTION_CHARS ? "description too short" : null,
    ].filter((reason): reason is string => Boolean(reason));
    if (reasons.length) {
      rejected++;
      rejectionReasons.push(`row ${index + 1}: ${reasons.join(", ")}`);
      continue;
    }
    const parts = item.location.split(",").map((part) => part.trim()).filter(Boolean);
    while (parts.length && COUNTRIES[config.country].aliases.includes(parts[parts.length - 1].toLowerCase())) parts.pop();
    const city = remote ? "Remote" : parts.length > 1 ? parts.slice(0, -1).join(", ") : parts[0] || null;
    const region = remote ? null : parts.length > 1 ? parts[parts.length - 1] : null;
    jobs.push({
      id: item.id, title: item.title, company: config.company, country: config.country,
      city, region, location: remote ? `Remote - ${config.country}` : [city, region, config.country].filter(Boolean).join(", "),
      locationType: workplace(item.workplaceType, remote), description: item.description,
      sourceUrl: item.sourceUrl, applyUrl: item.applyUrl, postedAt: item.postedAt,
      expiresAt: new Date(item.postedAt.getTime() + MAX_JOB_AGE_DAYS * 86_400_000),
      employmentType: employment(item.jobType, item.title), salaryText: item.salaryText,
    });
  }
  if (rows.length > MAX_POSTINGS_PER_BOARD) rejected += rows.length - MAX_POSTINGS_PER_BOARD;
  return { jobs, fetched: rows.length, rejected, errors: rejectionReasons.slice(0, 10) };
}
export function publicAtsCurrency(country: PublicAtsCountry): string { return COUNTRIES[country].currency; }
