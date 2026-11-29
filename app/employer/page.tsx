import { requirePageRole } from "@/lib/page-auth";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function EmployerHome() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id }, include: { _count: { select: { jobs: true } } } }) : null;
  const [applications, jobs] = company ? await Promise.all([
    db.application.count({ where: { job: { companyId: company.id } } }),
    db.job.findMany({ where: { companyId: company.id }, select: { status: true, expiresAt: true } }),
  ]) : [0, []];
  const now = new Date();
  const jobCounts = { active: company?.status === "PUBLISHED" ? jobs.filter((job) => job.status === "ACTIVE" && (!job.expiresAt || job.expiresAt > now)).length : 0, pending: jobs.filter((job) => job.status === "PENDING").length, paused: jobs.filter((job) => job.status === "PAUSED").length, closed: jobs.filter((job) => job.status === "CLOSED").length };
  return (
    <div className="shell page employer-home">
      <h1 className="page-title">Hiring desk</h1>
      {!company ? <div className="notice">No company profile yet. <Link href="/employer/profile">Create one</Link></div> : <>
        <div className="notice"><strong>{company.name}</strong> · Profile {company.status.toLowerCase()}. {company.status === "PUBLISHED" ? "Your company is approved to publish jobs." : "Company approval is required before jobs can go live."} <Link href="/employer/profile">Manage profile</Link></div>
        <div className="grid stats-grid">
          <Link className="card" href="/employer/jobs">{jobs.length} <span>Total jobs</span></Link>
          <Link className="card" href="/employer/jobs">{jobCounts.active} <span>Live jobs</span></Link>
          <Link className="card" href="/employer/jobs">{jobCounts.pending} <span>Awaiting review</span></Link>
          <Link className="card" href="/employer/jobs">{jobCounts.paused} <span>Paused</span></Link>
          <Link className="card" href="/employer/applications">{applications} <span>Applications</span></Link>
        </div>
      </>}
      <div className="action-row"><Link className="btn btn-amber" href="/employer/jobs/new">Post a job</Link><Link className="btn-line" href="/employer/jobs">Manage jobs</Link><Link className="btn-line" href="/employer/applications">Review applications</Link><Link className="btn-line" href="/employer/billing">Promote a job</Link></div>
    </div>
  );
}
