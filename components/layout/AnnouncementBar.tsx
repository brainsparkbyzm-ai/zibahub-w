import { db } from "@/lib/db";
import { AnnouncementBarClient } from "@/components/layout/AnnouncementBarClient";

export async function AnnouncementBar() {
  let liveJobs: number | null = null;
  try {
    liveJobs = await db.job.count({
      where: {
        status: "ACTIVE",
        isSeed: false,
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          { OR: [{ companyId: null }, { company: { status: "PUBLISHED", isSeed: false } }] },
        ],
      },
    });
  } catch {
    liveJobs = null;
  }
  return <AnnouncementBarClient liveJobs={liveJobs} />;
}
