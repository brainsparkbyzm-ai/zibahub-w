import { jobFingerprint } from "@/lib/job-fingerprint";

export type AggregatedJobForDeduplication = {
  id: string;
  title: string;
  externalCompanyName: string | null;
  country: string;
  region: string | null;
  city: string | null;
  description: string;
  createdAt: Date;
  applicationCount: number;
  savedCount: number;
};

export type AggregatedJobDuplicateGroup = {
  keeperId: string;
  duplicateIds: string[];
};

/**
 * Only collapse provider records whose complete normalized vacancy identity
 * matches. Different descriptions, employers or locations remain separate.
 * Prefer the record with the most candidate activity, then its oldest URL.
 */
export function findAggregatedJobDuplicates(jobs: AggregatedJobForDeduplication[]) {
  const byFingerprint = new Map<string, AggregatedJobForDeduplication[]>();

  for (const job of jobs) {
    const fingerprint = jobFingerprint(job);
    if (!fingerprint) continue;
    const group = byFingerprint.get(fingerprint) || [];
    group.push(job);
    byFingerprint.set(fingerprint, group);
  }

  const duplicateGroups: AggregatedJobDuplicateGroup[] = [];
  for (const group of byFingerprint.values()) {
    if (group.length < 2) continue;
    const ordered = [...group].sort((a, b) => {
      const activityA = a.applicationCount + a.savedCount;
      const activityB = b.applicationCount + b.savedCount;
      return activityB - activityA ||
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id);
    });
    duplicateGroups.push({
      keeperId: ordered[0].id,
      duplicateIds: ordered.slice(1).map((job) => job.id),
    });
  }

  return {
    duplicateGroups,
    duplicateIds: duplicateGroups.flatMap((group) => group.duplicateIds),
  };
}
