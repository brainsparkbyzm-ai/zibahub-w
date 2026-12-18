import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { publishedTrades } from "@/services/content";
import { titleCaseEnum } from "@/lib/format";
import { JobForm } from "@/features/jobs/JobForm";
import { EmployerDocuments } from "@/components/workspaces/EmployerDocuments";

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const job = await db.job.findFirst({ where: { id, company: { ownerId: user?.id || "" } }, include: { company: { select: { status: true } }, syndicationConsent: true } });
  if (!job) notFound();
  const trades = await publishedTrades();
  const documents = await db.employerDocument.findMany({ where: { jobId: job.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, category: true, originalName: true, sizeBytes: true, createdAt: true } });
  return (
    <div>
      <h1 className="page-title">Edit job</h1>
      <JobForm action={`/api/employer/jobs/${job.id}`} trades={trades} defaults={{
        title: job.title, description: job.description, tradeId: job.tradeId || "", country: job.country, region: job.region || "", city: job.city || "",
        salaryMin: job.salaryMin ? String(job.salaryMin / 100) : "", salaryMax: job.salaryMax ? String(job.salaryMax / 100) : "", salaryCurrency: job.salaryCurrency,
        salaryType: job.salaryType, employmentType: job.employmentType, experience: job.experience || "", skills: job.skills.join(", "),
        requirements: job.requirements || "", benefits: job.benefits || "", locationType: job.locationType, applicationMethod: job.applicationMethod,
        applicationTarget: job.applicationTarget || "", tier: job.tier,
        redistributionAllowed: String(Boolean(job.syndicationConsent)),
      }} />
      <EmployerDocuments documents={documents} jobId={job.id} />
      <section className="card zh-status-card" aria-label="Listing status actions">
        <div>
          <strong>Listing visibility</strong>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Current status: <strong>{titleCaseEnum(job.status)}</strong> · Visibility: <strong>{titleCaseEnum(job.tier)}</strong>. To upgrade a published job, visit <Link href="/employer/billing">Billing</Link>.
          </p>
        </div>
        <form action={`/api/employer/jobs/${job.id}/status`} method="post" className="row">
          <button className="btn-line" name="status" value="PAUSED" type="submit">Pause</button>
          {job.status === "PAUSED" && job.company?.status === "PUBLISHED" ? <button className="btn-line" name="status" value="ACTIVE" type="submit">Resume job</button> : null}
          <button className="btn-line" name="status" value="CLOSED" type="submit">Close</button>
          <button className="btn-line" name="status" value="PENDING" type="submit">Resubmit</button>
        </form>
      </section>
    </div>
  );
}
