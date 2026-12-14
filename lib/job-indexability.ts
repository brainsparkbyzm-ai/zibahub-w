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

function meaningfulDescriptionLength(value: string) {
  const visible = value
    .replace(/<[^>]*>/g, " ")
    .replace(/[*_#>]/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .split(/\s+/)
    .join(" ")
    .trim();

  // Cookie-consent banners and footer boilerplate are not job-description content.
  const meaningful = visible.replace(
    /(?:all rights reserved|cookie preferences|privacy preferences|we use technology, such as cookies|we use cookies to|this site uses cookies|by clicking ["']accept["']) [\s\S]*$/i,
    " ",
  );
  return meaningful.replace(/\s+/g, " ").trim().length;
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
 * Job pages enter the index only when they contain enough useful detail to
 * stand on their own. External-feed jobs also need an identified employer,
 * a valid source URL, an application destination and a specific locality.
 */
export function isIndexableJob(job: JobIndexabilityFields) {
  if (meaningfulDescriptionLength(job.description) < MIN_INDEXABLE_JOB_DESCRIPTION_CHARS) return false;
  if (!job.country.trim()) return false;

  if (job.companyId) return true;

  return Boolean(
    job.externalCompanyName?.trim() &&
    isHttpUrl(job.sourceUrl) &&
    job.applicationTarget?.trim() &&
    (job.city?.trim() || job.region?.trim()),
  );
}
