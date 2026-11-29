import Link from "next/link";
import { requirePageRole } from "@/lib/page-auth";
import { db } from "@/lib/db";
import { titleCaseEnum } from "@/lib/format";
import { EmptyState } from "@/components/ui/States";
import { ApiForm } from "@/components/forms/ApiForm";

export default async function EmployerJobs() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  const jobs = user ? await db.job.findMany({
    where: { company: { ownerId: user.id } },
    include: { company: { select: { status: true } } },
    orderBy: { createdAt: "desc" },
  }) : [];
  const now = new Date();

  return (
    <div className="shell page">
      <h1 className="page-title">My jobs</h1>
      {jobs.length === 0 ? <EmptyState title="No jobs posted" body="A new job is pending until an admin publishes it." href="/employer/jobs/new" action="Post a job" /> : (
        <div className="table-wrap"><table><thead><tr><th>Title</th><th>Status</th><th>Tier</th><th>Actions</th></tr></thead><tbody>
          {jobs.map((job) => {
            const canReopen = job.status === "PAUSED" && job.company?.status === "PUBLISHED" && (!job.expiresAt || job.expiresAt > now);
            return <tr key={job.id}>
              <td>{job.title}</td>
              <td>{titleCaseEnum(job.status)}</td>
              <td>{job.tier}</td>
              <td><div className="action-row">
                <Link href={`/employer/jobs/${job.id}/edit`}>Edit</Link>
                {job.status === "ACTIVE" || job.status === "PAUSED" ? (
                  <ApiForm action={`/api/employer/jobs/${job.id}/status`} submitLabel="Update status">
                    <select name="status" defaultValue={job.status === "ACTIVE" ? "PAUSED" : canReopen ? "ACTIVE" : "CLOSED"}>
                      {job.status === "ACTIVE" ? <option value="PAUSED">Pause</option> : canReopen ? <option value="ACTIVE">Reopen</option> : null}
                      <option value="CLOSED">Close job</option>
                    </select>
                  </ApiForm>
                ) : null}
                {job.status === "PAUSED" && !canReopen ? <span className="muted">Update expiry date and get company approval before reopening.</span> : null}
              </div></td>
            </tr>;
          })}
        </tbody></table></div>
      )}
    </div>
  );
}
