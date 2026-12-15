export const MIN_INDEXABLE_JOB_DESCRIPTION_CHARS = 160;
export const MIN_JOB_POSTING_SCHEMA_DESCRIPTION_CHARS = 500;

export type JobIndexabilityFields = {
  description: string;
  country: string;
  companyId: string | null;
  externalCompanyName: string | null;
  sourceUrl: string | null;
  applicationTarget: string | null;
  city: string | null;
  region: string | null;
};

function meaningfulDescriptionLength(value: string) {
  const visible = value
    .replace(/<[^>]*>/g, " ")
    .replace(/[*_#>]/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .split(/\\s+/)
    .join(" ")
    .trim();

  // Cookie-consent banners and footer boilerplate are not job-description content.
  const meaningful = visible.replace(
    /(?:all rights reserved|cookie preferences|privacy preferences|we use technology, such as cookies|we use cookies to|this site uses cookies|by clicking ["']accept["']) [\\s\\S]*$/i,
    " ",
  );
  return meaningful.replace(/\\s+/g, " ").trim().length;
}

function isHttpUrl(value: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

function hasIdentifiedEmployer(value: string | null) {
  const employer = value?.trim().toLocaleLowerCase();
  if (!employer) return false;
  return !new Set([
    "employer not listed",
    "unknown employer",
    "employer unknown",
    "undisclosed employer",
    "not disclosed",
    "n/a",
    "na",
    "unknown",
  ]).has(employer);
}

/**
 * Index a concise but real external vacancy snippet only when it also has a
 * named employer, source/application URLs and a specific locality. The 160
 * character threshold is an internal data-quality guard, not a Google rule.
 */
export function isIndexableJob(job: JobIndexabilityFields) {
  if (meaningfulDescriptionLength(job.description) < MIN_INDEXABLE_JOB_DESCRIPTION_CHARS) return false;
  if (!job.country.trim()) return false;

  if (job.companyId) return true;

  return Boolean(
    hasIdentifiedEmployer(job.externalCompanyName) &&
    isHttpUrl(job.sourceUrl) &&
    isHttpUrl(job.applicationTarget) &&
    (job.city?.trim() || job.region?.trim()),
  );
}

/**
 * JobPosting structured data is stricter than ordinary page indexability:
 * only emit it when the underlying vacancy contains full, meaningful details.
 */
export function isJobPostingSchemaEligible(job: JobIndexabilityFields) {
  return isIndexableJob(job) &&
    meaningfulDescriptionLength(job.description) >= MIN_JOB_POSTING_SCHEMA_DESCRIPTION_CHARS;
}
