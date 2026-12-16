import { db } from "@/lib/db";
import { findAggregatedJobDuplicates } from "@/lib/job-feed-reconciliation";

const AGGREGATED_SOURCES = ["JOOBLE", "YUBHUB"] as const;
const UPDATE_BATCH_SIZE = 250;

/**
 * Keep the feed truthful without deleting source records:
 * - move expired provider listings out of ACTIVE;
 * - remove salary figures whose pay period is unknown;
 * - expire exact duplicate provider copies only when no candidate has saved
 *   or applied to that copy. Candidate-referenced duplicate URLs are retained.
 *
 * Employer-created jobs are intentionally outside this reconciliation.
 */
export async function reconcileAggregatedJobFeed(now = new Date()) {
  const stale = await db.job.updateMany({
    where: {
      source: { in: [...AGGREGATED_SOURCES] },
      isSeed: false,
      status: "ACTIVE",
      expiresAt: { lte: now },
    },
    data: { status: "EXPIRED" },
  });

  const ambiguousSalary = await db.job.updateMany({
    where: {
      source: { in: [...AGGREGATED_SOURCES] },
      isSeed: false,
      status: "ACTIVE",
      salaryType: "UNSPECIFIED",
      OR: [
        { salaryMin: { not: null } },
        { salaryMax: { not: null } },
      ],
    },
    data: { salaryMin: null, salaryMax: null },
  });

  const activeJobs = await db.job.findMany({
    where: {
      source: { in: [...AGGREGATED_SOURCES] },
      isSeed: false,
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    select: {
      id: true,
      title: true,
      externalCompanyName: true,
      country: true,
      region: true,
      city: true,
      description: true,
      createdAt: true,
      _count: { select: { applications: true, saves: true } },
    },
  });

  const duplicatePlan = findAggregatedJobDuplicates(activeJobs.map((job) => ({
    id: job.id,
    title: job.title,
    externalCompanyName: job.externalCompanyName,
    country: job.country,
    region: job.region,
    city: job.city,
    description: job.description,
    createdAt: job.createdAt,
    applicationCount: job._count.applications,
    savedCount: job._count.saves,
  })));

  let duplicateRecordsExpired = 0;
  for (let start = 0; start < duplicatePlan.duplicateIds.length; start += UPDATE_BATCH_SIZE) {
    const ids = duplicatePlan.duplicateIds.slice(start, start + UPDATE_BATCH_SIZE);
    const result = await db.job.updateMany({
      where: {
        id: { in: ids },
        source: { in: [...AGGREGATED_SOURCES] },
        isSeed: false,
        status: "ACTIVE",
      },
      data: { status: "EXPIRED" },
    });
    duplicateRecordsExpired += result.count;
  }

  return {
    staleRecordsExpired: stale.count,
    ambiguousSalaryRangesCleared: ambiguousSalary.count,
    activeProviderJobsReviewed: activeJobs.length,
    exactDuplicateGroupsFound: duplicatePlan.duplicateGroups.length,
    exactDuplicateRecordsExpired: duplicateRecordsExpired,
    candidateReferencedDuplicatesProtected: duplicatePlan.protectedDuplicateIds.length,
  };
}
