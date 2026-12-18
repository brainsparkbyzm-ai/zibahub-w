import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { EmptyState } from "@/components/ui/States";

export default async function CandidatesPage() {
  const user = await getCurrentUser();
  const applicants = user ? await db.application.findMany({ where: { job: { company: { ownerId: user.id } }, status: { in: ["SHORTLISTED", "REVIEWING"] } }, include: { user: true, job: true } }) : [];
  const saved = user ? await db.savedCandidate.findMany({ where: { employerId: user.id }, include: { candidate: true } }) : [];
  return (
    <div>
      <h1 className="page-title">Candidates</h1>
      <h2>In review</h2>
      {applicants.length === 0 ? <EmptyState title="No shortlisted candidates" body="Update an application status to reviewing or shortlisted." /> : (
        <div className="list">
          {applicants.map((row) => (
            <article key={row.id} className="card"><strong>{row.user.name}</strong><p>{row.job.title} · {row.user.headline || "No headline"}</p>
              <form action="/api/employer/candidates" method="post"><input type="hidden" name="candidateId" value={row.user.id} /><button className="btn-line" type="submit">Save candidate</button></form>
            </article>
          ))}
        </div>
      )}
      <h2>Saved</h2>
      {saved.length === 0 ? <EmptyState title="No saved candidates" body="Save candidates from applications in review to build your shortlist." /> : (
        <div className="list">
          {saved.map((row) => <article key={row.id} className="card"><strong>{row.candidate.name}</strong><p className="muted">{row.candidate.email}</p></article>)}
        </div>
      )}
    </div>
  );
}
