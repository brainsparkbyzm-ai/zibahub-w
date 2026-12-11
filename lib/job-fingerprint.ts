import { createHash } from "node:crypto";

export type JobFingerprintInput = {
  title: string;
  externalCompanyName?: string | null;
  country: string;
  region?: string | null;
  city?: string | null;
  postedAt?: Date | string | null;
  description: string;
};

function normalize(value: string | null | undefined) {
  return (value || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Fingerprint only indistinguishable provider copies. Pay is intentionally
 * excluded because aggregators may attach slightly different salary metadata
 * to the same text listing; company, precise location, post date and body must
 * all match. A missing-employer placeholder is treated as a literal identity,
 * and is deduped only when the full normalized description also matches.
 * Listings without a trustworthy posting date are deliberately not fingerprinted.
 */
export function jobFingerprint(job: JobFingerprintInput): string | null {
  const title = normalize(job.title);
  const employer = normalize(job.externalCompanyName);
  const country = normalize(job.country);
  const region = normalize(job.region);
  const city = normalize(job.city);
  const description = normalize(job.description);

  if (
    title.length < 3 ||
    !employer ||
    !country ||
    (!city && !region) ||
    description.length < 60 ||
    !job.postedAt
  ) {
    return null;
  }

  const postedAt = new Date(job.postedAt);
  if (Number.isNaN(postedAt.getTime())) return null;

  const identity = [
    title,
    employer,
    country,
    region,
    city,
    postedAt.toISOString().slice(0, 10),
    description,
  ].join("|");

  return createHash("sha256").update(identity).digest("hex");
}
