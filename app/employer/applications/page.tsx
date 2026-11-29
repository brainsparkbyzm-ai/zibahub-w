import { requirePageRole } from "@/lib/page-auth";
import { db } from "@/lib/db";
import { titleCaseEnum } from "@/lib/format";
import { EmptyState } from "@/components/ui/States";

const nextApplicationStatuses: Record<string, string[]> = { SUBMITTED: ["REVIEWING", "REJECTED"], REVIEWING: ["SHORTLISTED", "REJECTED"], SHORTLISTED: ["HIRED", "REJECTED"], REJECTED: [], HIRED: [], WITHDRAWN: [] };

export default async function EmployerApplications() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  const rows = user ? await db.application.findMany({ where: { job: { company: { ownerId: user.id, status: "PUBLISHED" } } }, include: { job: true, user: true }, orderBy: { createdAt: "desc" } }) : [];
  return (
    <div className="shell page">
      <h1 className="page-title">Applications</h1>
      {rows.length === 0 ? <EmptyState title="No applicants yet" body="Applications appear after a verified candidate applies on ZibaHub." /> : (
        <div className="table-wrap"><table><thead><tr><th>Candidate</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
          {rows.map((row) => <tr key={row.id}><td>{row.user.name}<br />{row.user.email}{row.resumeUrl?.startsWith("https://") ? <><br /><a href={row.resumeUrl} target="_blank" rel="noopener noreferrer">View resume</a></> : null}{row.coverLetter ? <details><summary>Cover letter</summary><p>{row.coverLetter}</p></details> : null}</td><td>{row.job.title}</td><td>{titleCaseEnum(row.status)}</td><td>
            <form action={`/api/employer/applications/${row.id}`} method="post">
              <select name="status" defaultValue={row.status}>
                {[row.status, ...(nextApplicationStatuses[row.status] || [])].map((status) => <option key={status} value={status}>{titleCaseEnum(status)}</option>)}
              </select>
              <button className="btn-line" type="submit">Update</button>
            </form>
          </td></tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
