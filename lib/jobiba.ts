import { parseImportedSalary } from "@/lib/salary";
import { hasMinimumImportedJobDescription, isLikelyServiceRequestTitle, normalizeEmployerName } from "@/lib/job-quality";

export const JOBIBA_MARKETS = [
  { country: "United States", code: "us", currency: "USD" },
  { country: "United Kingdom", code: "uk", currency: "GBP" },
  { country: "Canada", code: "ca", currency: "CAD" },
  { country: "Germany", code: "de", currency: "EUR" },
  { country: "France", code: "fr", currency: "EUR" },
  { country: "Australia", code: "au", currency: "AUD" },
  { country: "New Zealand", code: "nz", currency: "NZD" },
] as const;

export type JobibaMarket = (typeof JOBIBA_MARKETS)[number];

export function isJobibaFeedApproved(value: string | undefined = process.env.JOBIBA_FEED_APPROVED): boolean {
  return value === "true";
}

export type JobibaJob = {
  id?: unknown;
  title?: unknown;
  url?: unknown;
  apply_url?: unknown;
  company?: unknown;
  location?: unknown;
  description?: unknown;
  employment_type?: unknown;
  remote_type?: unknown;
  salary_min?: unknown;
  salary_max?: unknown;
  salary_currency?: unknown;
  salary_period?: unknown;
  date_posted?: unknown;
  first_seen_at?: unknown;
  expiry_date?: unknown;
  skills?: unknown;
};

export type JobibaMappedJob = {
  externalId: string;
  title: string;
  description: string;
  externalCompanyName: string;
  sourceUrl: string;
  applicationTarget: string;
  country: string;
  city: string | null;
  region: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryType: "HOURLY" | "DAILY" | "ANNUAL" | "UNSPECIFIED";
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "APPRENTICESHIP" | "TEMPORARY" | "SEASONAL";
  locationType: "ON_SITE" | "REMOTE" | "HYBRID";
  tradeSlug: string;
  postedAt: Date;
  expiresAt: Date;
  skills: string[];
  isApprenticeship: boolean;
};

const TRADE_RULES: Record<string, RegExp> = {
  electrician: /\b(electrician|electrical fitter|electrical technician|electric(al)? apprentice|elektriker|elektroinstallateur|elektroniker|electricien)\b/i,
  hvac: /\b(hvac|heating technician|ventilation technician|refrigeration technician|air conditioning technician|klimatechniker|kaeltetechniker|frigoriste)\b/i,
  plumber: /\b(plumber|plumbing technician|pipefitter|pipe fitter|sanitarinstallateur|anlagenmechaniker shk|plombier)\b/i,
  welder: /\b(welder|welding technician|fabricator|fabrication welder|schweisser|soudeur|chaudronnier)\b/i,
  construction: /\b(construction worker|construction operative|construction labourer|construction laborer|bauarbeiter|maurer|macon|ouvrier btp)\b/i,
  carpenter: /\b(carpenter|joiner|cabinet maker|zimmerer|tischler|menuisier|charpentier)\b/i,
  mechanic: /\b(mechanic|automotive technician|diesel technician|vehicle mechanic|kfz-mechatroniker|mecanicien automobile)\b/i,
  roofer: /\b(roofer|roofing technician|roofing installer|dachdecker|couvreur)\b/i,
  "heavy-equipment": /\b(heavy equipment operator|excavator operator|bulldozer operator|crane operator|loader operator|baggerfahrer|conducteur d'engins)\b/i,
  "industrial-maintenance": /\b(industrial maintenance|maintenance mechanic|maintenance technician|millwright|plant mechanic|technicien de maintenance|instandhalter)\b/i,
};

function cleanText(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Preserve the supplied Jobiba URL byte-for-byte after trimming, because
 * Jobiba's feed rules require the View/Apply click to use its direct URL unchanged.
 */
export function safeJobibaJobUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  const raw = value.trim();
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.hostname !== "jobiba.com" || url.username || url.password || url.port) return null;
    if (url.href !== raw) return null;
    if (!url.pathname.startsWith("/job/")) return null;
    return raw;
  } catch {
    return null;
  }
}

function parseLocation(value: string, country: string) {
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
  const last = parts.at(-1)?.toLowerCase() || "";
  const aliases: Record<string, string[]> = {
    "United States": ["united states", "usa", "us"],
    "United Kingdom": ["united kingdom", "uk", "great britain"],
    Canada: ["canada"],
    Germany: ["germany", "deutschland"],
    France: ["france"],
    Australia: ["australia"],
    "New Zealand": ["new zealand"],
  };
  if ((aliases[country] || []).includes(last)) parts.pop();
  return {
    city: parts.length > 1 ? parts.slice(0, -1).join(", ") : parts[0] || null,
    region: parts.length > 1 ? parts[parts.length - 1] : null,
  };
}

function employmentType(value: unknown, title: string): JobibaMappedJob["employmentType"] {
  const text = typeof value === "string" ? value.toLowerCase() : "";
  if (text.includes("apprentice") || /\b(apprentice|apprenticeship)\b/i.test(title)) return "APPRENTICESHIP";
  if (text.includes("part")) return "PART_TIME";
  if (text.includes("contract")) return "CONTRACT";
  if (text.includes("temporary") || text.includes("intern")) return "TEMPORARY";
  if (text.includes("season")) return "SEASONAL";
  return "FULL_TIME";
}

function locationType(value: unknown): JobibaMappedJob["locationType"] {
  const text = typeof value === "string" ? value.toLowerCase() : "";
  if (text.includes("remote")) return "REMOTE";
  if (text.includes("hybrid")) return "HYBRID";
  return "ON_SITE";
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseSalary(job: JobibaJob, fallbackCurrency: string) {
  const currency = typeof job.salary_currency === "string" && /^[A-Z]{3}$/i.test(job.salary_currency)
    ? job.salary_currency.toUpperCase()
    : fallbackCurrency;
  const min = typeof job.salary_min === "number" || typeof job.salary_min === "string" ? Number(job.salary_min) : Number.NaN;
  const max = typeof job.salary_max === "number" || typeof job.salary_max === "string" ? Number(job.salary_max) : Number.NaN;
  const period = typeof job.salary_period === "string" ? job.salary_period.toUpperCase() : "";
  if (!Number.isFinite(min) && !Number.isFinite(max)) {
    return { salaryMin: null, salaryMax: null, salaryCurrency: currency, salaryType: "UNSPECIFIED" as const };
  }
  const amount = Number.isFinite(min) && Number.isFinite(max)
    ? `${min} - ${max}`
    : String(Number.isFinite(min) ? min : max);
  const periodText: Record<string, string> = {
    HOUR: "per hour",
    DAY: "per day",
    WEEK: "per week",
    MONTH: "per month",
    YEAR: "per year",
  };
  const parsed = parseImportedSalary(`${currency} ${amount} ${periodText[period] || ""}`, currency);
  return parsed;
}

export function matchJobibaTrade(title: string): string | null {
  if (/\b(manager|management|director|project manager|intern(ship)?|student|software|data|cloud|network|cyber|devops)\b/i.test(title)) return null;
  const matches = Object.entries(TRADE_RULES).filter(([, pattern]) => pattern.test(title));
  return matches.length === 1 ? matches[0][0] : null;
}

export function mapJobibaJob(
  input: unknown,
  market: JobibaMarket,
  now = new Date(),
): JobibaMappedJob | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const job = input as JobibaJob;
  const id = typeof job.id === "string" || typeof job.id === "number" ? String(job.id).trim() : "";
  const title = typeof job.title === "string" ? cleanText(job.title).slice(0, 140) : "";
  const sourceUrl = safeJobibaJobUrl(job.url);
  const applyUrl = safeJobibaJobUrl(job.apply_url);
  const employer = normalizeEmployerName(job.company);
  const description = typeof job.description === "string" ? cleanText(job.description.slice(0, 12000)) : "";
  const location = typeof job.location === "string" ? cleanText(job.location.slice(0, 200)) : "";
  const postedAt = parseDate(job.date_posted) || parseDate(job.first_seen_at) || now;
  const expiresAt = parseDate(job.expiry_date) || new Date(postedAt.getTime() + 30 * 86400000);
  const tradeSlug = title ? matchJobibaTrade(title) : null;

  if (!id || id.length > 120 || !title || !sourceUrl || !applyUrl || sourceUrl !== applyUrl) return null;
  if (!employer || /^private employer$/i.test(employer) || !hasMinimumImportedJobDescription(description)) return null;
  if (isLikelyServiceRequestTitle(title) || !tradeSlug) return null;
  if (!location || expiresAt <= now || postedAt.getTime() > now.getTime() + 86400000) return null;
  if (now.getTime() - postedAt.getTime() > 90 * 86400000) return null;

  const place = parseLocation(location, market.country);
  const salary = parseSalary(job, market.currency);
  const jobType = employmentType(job.employment_type, title);
  const skills = Array.isArray(job.skills)
    ? job.skills.filter((skill): skill is string => typeof skill === "string").map((skill) => cleanText(skill).slice(0, 80)).filter(Boolean).slice(0, 20)
    : [];

  return {
    externalId: id,
    title,
    description: `${description}\n\nSource: Jobiba.com.`,
    externalCompanyName: employer,
    sourceUrl,
    applicationTarget: applyUrl,
    country: market.country,
    city: place.city,
    region: place.region,
    salaryMin: salary.salaryMin,
    salaryMax: salary.salaryMax,
    salaryCurrency: salary.salaryCurrency,
    salaryType: salary.salaryType,
    employmentType: jobType,
    locationType: locationType(job.remote_type),
    tradeSlug,
    postedAt,
    expiresAt,
    skills,
    isApprenticeship: jobType === "APPRENTICESHIP",
  };
}
