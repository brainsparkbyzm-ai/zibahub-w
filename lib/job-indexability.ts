export const MIN_INDEXABLE_JOB_DESCRIPTION_CHARS = 500;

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

function visibleDescriptionLength(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/[*_#>]/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .split(/\s+/)
    .join(" ")
    .trim()
    .length;
}

function isHttpUrl(value: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Job pages enter the index only when they contain enough original detail to
 * be useful independently of the search-results page. Employer-owned jobs
 * need a substantial description. External-feed jobs also need a named
 * employer, a usable source/application link and a specific locality.
 */
export function isIndexableJob(job: JobIndexabilityFields) {
  if (visibleDescriptionLength(job.description) < MIN_INDEXABLE_JOB_DESCRIPTION_CHARS) return false;
  if (!job.country.trim()) return false;

  if (job.companyId) return true;

  return Boolean(
    job.externalCompanyName?.trim() &&
    isHttpUrl(job.sourceUrl) &&
    job.applicationTarget?.trim() &&
    (job.city?.trim() || job.region?.trim()),
  );
}
