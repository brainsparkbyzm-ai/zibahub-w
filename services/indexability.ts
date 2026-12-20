import { db } from "@/lib/db";
import { isIndexableJob } from "@/lib/job-indexability";

export async function countIndexableCountryJobs(country: string): Promise<number> {
  const jobs = await db.job.findMany({
    where: {
      country,
      status: "ACTIVE",
      isSeed: false,
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
        { OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }] },
      ],
    },
    select: {
      description: true,
      country: true,
      companyId: true,
      externalCompanyName: true,
      sourceUrl: true,
      applicationTarget: true,
      city: true,
      region: true,
    },
  });

  return jobs.filter(isIndexableJob).length;
}
