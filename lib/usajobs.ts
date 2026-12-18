import { createHash } from "node:crypto";

const TITLE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical apprentice|electrical technician|electrical mechanic|electrical worker|wireman)\b/i,
  hvac: /\b(hvac|heating and air conditioning equipment mechanic|air conditioning equipment mechanic|refrigeration mechanic|refrigeration technician)\b/i,
  plumber: /\b(plumber|plumbing|pipefitter|pipe fitter|plumbing mechanic)\b/i,
  welder: /\b(welder|welding|welding specialist)\b/i,
  construction: /\b(construction worker|construction laborer|mason|bricklayer|brickmason|cement mason|concrete finisher)\b/i,
  carpenter: /\b(carpenter|carpentry|cabinet maker|cabinetmaker)\b/i,
  mechanic: /\b(automotive mechanic|auto mechanic|motor vehicle mechanic|diesel mechanic|automotive technician)\b/i,
  roofer: /\b(roofer|roofing mechanic|roofing worker)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|equipment operator|heavy mobile equipment mechanic|tractor operator|crane operator|mobile equipment mechanic)\b/i,
  "industrial-maintenance": /\b(maintenance mechanic|industrial equipment mechanic|machinery maintenance|utility systems repairer|plant maintenance mechanic|maintenance technician)\b/i,
};

export type UsajobsMappedJob = {
  externalId: string;
  title: string;
  description: string;
  externalCompanyName: string;
  sourceUrl: string;
  applicationTarget: string;
  tradeSlug: string;
  country: "United States";
  region: string | null;
  city: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: "USD";
  salaryType: "HOURLY" | "ANNUAL" | "DAILY" | "UNSPECIFIED";
  employmentType: "FULL_TIME" | "PART_TIME" | "APPRENTICESHIP" | "TEMPORARY";
  locationType: "ON_SITE" | "REMOTE" | "HYBRID";
  requirements: string | null;
  benefits: string | null;
  postedAt: Date;
  expiresAt: Date;
  isApprenticeship: boolean;
};

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : {};
}

function clean(value: unknown, maxLength = 12000): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    // Decode supported entities in one pass so nested entities are not decoded twice.
    .replace(/&(?:nbsp|#160|quot|#39|apos|lt|gt|amp);/gi, (entity) => {
      switch (entity.toLowerCase()) {
        case "&nbsp;":
        case "&#160;": return " ";
        case "&quot;": return '"';
        case "&#39;":
        case "&apos;": return "'";
        case "&lt;": return "<";
        case "&gt;": return ">";
        case "&amp;": return "&";
        default: return entity;
      }
    })
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function matchUsajobsTradeSlug(title: string): string | null {
  const matches = Object.entries(TITLE_RULES).filter(([, pattern]) => pattern.test(title));
  return matches.length === 1 ? matches[0][0] : null;
}

function safeUsajobsUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !["usajobs.gov", "www.usajobs.gov"].includes(url.hostname.toLowerCase()) || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function safeApplicationUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseAmount(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const amount = Number(String(value).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 21_474_836.47) return null;
  return Math.round(amount * 100);
}

function parseSalary(descriptor: RecordValue) {
  const rows = Array.isArray(descriptor.PositionRemuneration) ? descriptor.PositionRemuneration : [];
  const salary = record(rows[0]);
  const period = clean(salary.Description, 100).toLowerCase();
  let salaryType: UsajobsMappedJob["salaryType"] = "UNSPECIFIED";
  if (/hour|hourly|per hr/.test(period)) salaryType = "HOURLY";
  else if (/year|annual|annum/.test(period)) salaryType = "ANNUAL";
  else if (/day|daily/.test(period)) salaryType = "DAILY";
  if (salaryType === "UNSPECIFIED") {
    return { salaryMin: null, salaryMax: null, salaryType };
  }
  const salaryMin = parseAmount(salary.MinimumRange);
  const salaryMax = parseAmount(salary.MaximumRange);
  if ((salaryMin != null && salaryMin > 2_147_483_647) || (salaryMax != null && salaryMax > 2_147_483_647)) {
    return { salaryMin: null, salaryMax: null, salaryType: "UNSPECIFIED" as const };
  }
  return { salaryMin, salaryMax, salaryType };
}

function mapLocation(descriptor: RecordValue) {
  const locations = Array.isArray(descriptor.PositionLocation) ? descriptor.PositionLocation : [];
  const first = record(locations[0]);
  const country = clean(first.CountryCode, 80).toLowerCase();
  if (!country || (country !== "united states" && country !== "us" && country !== "usa")) {
    return null;
  }
  const region = clean(first.CountrySubDivisionCode, 100) || null;
  const rawCity = clean(first.CityName || descriptor.PositionLocationDisplay, 180);
  let city: string | null = rawCity || null;
  if (city && region) {
    const parts = city.split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length > 1 && parts[parts.length - 1].toLowerCase() === region.toLowerCase()) {
      city = parts.slice(0, -1).join(", ") || null;
    }
  }
  if (city && region && city.toLowerCase() === region.toLowerCase()) city = null;
  if (!city && !region) return null;
  const locationText = `${rawCity} ${clean(descriptor.PositionLocationDisplay, 180)}`;
  const locationType: UsajobsMappedJob["locationType"] = /\bremote\b/i.test(locationText) ? "REMOTE" : /\bhybrid\b/i.test(locationText) ? "HYBRID" : "ON_SITE";
  return { country: "United States" as const, city, region, locationType };
}

function joinDetails(values: Array<[string, unknown]>, maxLength: number) {
  return values
    .map(([label, value]) => ({ label, text: clean(value, 6000) }))
    .filter((item) => item.text.length > 0)
    .map((item) => `${item.label}\n${item.text}`)
    .join("\n\n")
    .slice(0, maxLength);
}

export function mapUsajobsJob(raw: unknown, now = new Date()): UsajobsMappedJob | null {
  const item = record(raw);
  const descriptor = record(item.MatchedObjectDescriptor);
  const title = clean(descriptor.PositionTitle, 160);
  const tradeSlug = title ? matchUsajobsTradeSlug(title) : null;
  const sourceUrl = safeUsajobsUrl(descriptor.PositionURI);
  const applyRows = Array.isArray(descriptor.ApplyURI) ? descriptor.ApplyURI : [];
  const applicationTarget = safeApplicationUrl(applyRows[0]) || sourceUrl;
  const company = clean(descriptor.OrganizationName || descriptor.DepartmentName, 180);
  const location = mapLocation(descriptor);
  const id = clean(descriptor.PositionID || item.MatchedObjectId, 512);
  const postedAt = parseDate(descriptor.PublicationStartDate);
  const closeAt = parseDate(descriptor.ApplicationCloseDate || descriptor.PositionEndDate);
  const details = record(record(descriptor.UserArea).Details);

  if (!title || !tradeSlug || !sourceUrl || !applicationTarget || !company || !location || !id || !postedAt) return null;
  if (postedAt.getTime() > now.getTime() + 86_400_000 || now.getTime() - postedAt.getTime() > 30 * 86_400_000) return null;
  if (closeAt && closeAt.getTime() <= now.getTime()) return null;

  const description = joinDetails([
    ["Job summary", details.JobSummary],
    ["Major duties", details.MajorDuties],
    ["Qualification summary", descriptor.QualificationSummary],
    ["Requirements", details.Requirements],
    ["Education", details.Education],
    ["Other information", details.OtherInformation],
  ], 18000);
  if (description.replace(/\s/g, "").length < 160) return null;

  const requirements = joinDetails([
    ["Qualifications", descriptor.QualificationSummary],
    ["Requirements", details.Requirements],
    ["Education", details.Education],
    ["Required documents", details.RequiredDocuments],
  ], 5000) || null;
  const benefits = clean(details.Benefits, 4000) || null;
  const salary = parseSalary(descriptor);
  const schedules = Array.isArray(descriptor.PositionSchedule) ? descriptor.PositionSchedule : [];
  const scheduleText = schedules.map((entry) => clean(record(entry).Name, 80)).join(" ").toLowerCase();
  const apprenticeship = /\b(apprentice|apprenticeship)\b/i.test(title);
  const employmentType = apprenticeship ? "APPRENTICESHIP"
    : /part.time/.test(scheduleText) ? "PART_TIME"
      : /intermittent|temporary/.test(scheduleText) ? "TEMPORARY"
        : "FULL_TIME";
  const expiresAt = closeAt || new Date(now.getTime() + 30 * 86_400_000);
  const retrieved = now.toISOString().slice(0, 10);
  const attributedDescription = `${description}\n\nSource: USAJOBS (U.S. Office of Personnel Management). Original announcement: ${sourceUrl}. Retrieved: ${retrieved}. ZibaHub is an independent listing service and is not affiliated with or endorsed by the U.S. Government.`;
  const externalId = createHash("sha256").update(id).digest("hex");

  return {
    externalId, title, description: attributedDescription, externalCompanyName: company,
    sourceUrl, applicationTarget, tradeSlug, country: location.country,
    region: location.region, city: location.city, ...salary, salaryCurrency: "USD",
    employmentType, locationType: location.locationType, requirements, benefits,
    postedAt, expiresAt, isApprenticeship: apprenticeship,
  };
}
