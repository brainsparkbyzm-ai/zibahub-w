import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { titleCaseEnum } from "@/lib/format";

export default async function EmployerHome() {
  const user = await getCurrentUser();
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id }, include: { _count: { select: { jobs: true } } } }) : null;
  const applications = company ? await db.application.count({ where: { job: { companyId: company.id } } }) : 0;
  return (
    <div className="zh-employer-home">
      <h1 className="page-title">Hiring desk</h1>
      {!company ? (
        <div className="notice">
          No company profile yet. <Link href="/employer/profile">Create one</Link> before publishing vacancies.
        </div>
      ) : (
        <>
          <div className="grid-3">
            <Link className="metric card" href="/employer/profile">
              <b>{titleCaseEnum(company.status)}</b>
              {company.name}
            </Link>
            <Link className="metric card" href="/employer/jobs">
              <b>{company._count.jobs}</b>
              Posted jobs
            </Link>
            <Link className="metric card" href="/employer/applications">
              <b>{applications}</b>
              Applications
            </Link>
          </div>
          <p className="muted" style={{ marginTop: 14 }}>
            {company.status !== "PUBLISHED"
              ? "Complete your company profile and activate it with the direct one-time payment window."
              : "Your company listing is live; standard jobs can publish automatically."}
          </p>
        </>
      )}
      <div className="row" style={{ marginTop: 18 }}>
        <Link className="btn btn-amber" href="/employer/jobs/new">Post a job</Link>
        <Link className="btn btn-ghost" href="/employer/jobs">Manage jobs</Link>
        {company ? (
          company.status !== "PUBLISHED"
            ? <Link className="btn btn-amber" href="/employer/profile?checkout=company-listing">Activate company listing</Link>
            : <Link className="btn-line" href="/employer/profile">Manage company profile</Link>
        ) : (
          <Link className="btn btn-amber" href="/employer/profile">Create company profile</Link>
        )}
      </div>
    </div>
  );
}
