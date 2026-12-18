import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { EmptyState } from "@/components/ui/States";

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  const jobs = user ? await db.job.findMany({ where: { company: { ownerId: user.id } }, include: { _count: { select: { applications: true } } } }) : [];
  const max = Math.max(1, ...jobs.map((job) => job.viewCount));
  return (
    <div>
      <h1 className="page-title">Analytics</h1>
      {jobs.length === 0 ? (
        <EmptyState title="No listing metrics yet" body="Post a job to track views and candidate applications." href="/employer/jobs/new" action="Post a job" />
      ) : (
        <div className="bars">
          {jobs.map((job) => (
            <div key={job.id}>
              <span>{job.title} · {job.viewCount} views · {job._count.applications} applications</span>
              <div className="bar"><span style={{ width: `${(job.viewCount / max) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
