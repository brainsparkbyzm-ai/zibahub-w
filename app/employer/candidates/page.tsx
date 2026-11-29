import { requirePageRole } from "@/lib/page-auth";
import { db } from "@/lib/db";
import { EmptyState } from "@/components/ui/States";

export default async function CandidatesPage() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  const company = user ? await db.company.findFirst({
    where: { ownerId: user.id, status: "PUBLISHED" },
    select: { id: true },
  }) : null;
  const applicants = company ? await db.application.findMany({
    where: {
      job: { companyId: company.id },
      user: { role: "USER", status: "ACTIVE" },
      status: { in: ["SHORTLISTED", "REVIEWING"] },
    },
    include: { user: true, job: true },
  }) : [];
  const saved = company ? await db.savedCandidate.findMany({
    where: { employerId: user!.id, candidate: { role: "USER", status: "ACTIVE" } },
    include: { candidate: true },
  }) : [];
  return (
    <div className="shell page">
      <h1 className="page-title">Candidates</h1>
      <h2>In review</h2>
      {applicants.length === 0 ? <EmptyState title="No shortlisted candidates" body="Update an application status to reviewing or shortlisted." /> : applicants.map((row) => (
        <article key={row.id} className="card"><strong>{row.user.name}</strong><p>{row.job.title} · {row.user.headline || "No headline"}</p>
          <form action="/api/employer/candidates" method="post"><input type="hidden" name="candidateId" value={row.user.id} /><button className="btn-line" type="submit">Save candidate</button></form>
        </article>
      ))}
      <h2>Saved</h2>
      {saved.map((row) => <p key={row.id}>{row.candidate.name} · {row.candidate.email}</p>)}
    </div>
  );
}
