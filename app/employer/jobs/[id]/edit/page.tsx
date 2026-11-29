import { notFound } from "next/navigation";
import { requirePageRole } from "@/lib/page-auth";
import { db } from "@/lib/db";
import { publishedTrades } from "@/services/content";
import { JobForm } from "@/features/jobs/JobForm";

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], `/employer/jobs/${id}/edit`);
  const job = await db.job.findFirst({ where: { id, company: { ownerId: user.id } } });
  if (!job) notFound();
  const trades = await publishedTrades();
  const canReopen = job.status === "PAUSED" && (!job.expiresAt || job.expiresAt > new Date()) && (await db.company.findFirst({ where: { ownerId: user.id, status: "PUBLISHED" }, select: { id: true } })) !== null;
  return (
    <div className="shell page">
      <h1 className="page-title">Edit job</h1>
      <JobForm action={`/api/employer/jobs/${job.id}`} trades={trades} defaults={{
        title: job.title, description: job.description, tradeId: job.tradeId || "", country: job.country, region: job.region || "", city: job.city || "",
        salaryMin: job.salaryMin ? String(job.salaryMin / 100) : "", salaryMax: job.salaryMax ? String(job.salaryMax / 100) : "", salaryCurrency: job.salaryCurrency,
        salaryType: job.salaryType, employmentType: job.employmentType, experience: job.experience || "", skills: job.skills.join(", "),
        requirements: job.requirements || "", benefits: job.benefits || "", locationType: job.locationType, applicationMethod: job.applicationMethod,
        applicationTarget: job.applicationTarget || "", expiresAt: job.expiresAt?.toISOString().slice(0, 10) || "", tier: job.tier,
      }} />
      {job.status === "ACTIVE" || job.status === "PAUSED" ? <form action={`/api/employer/jobs/${job.id}/status`} method="post" style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {job.status === "ACTIVE" ? <button className="btn-line" name="status" value="PAUSED" type="submit">Pause job</button> : canReopen ? <button className="btn-line" name="status" value="ACTIVE" type="submit">Reopen job</button> : <span className="muted">Update expiry date and get company approval before reopening.</span>}
        <button className="btn-line" name="status" value="CLOSED" type="submit">Close job</button>
      </form> : job.status === "REJECTED" ? <p className="notice">Update and save this listing to resubmit it for admin review.</p> : job.status === "PENDING" ? <p className="notice">This job is awaiting admin review.</p> : job.status === "CLOSED" ? <p className="notice">This job is closed. Create a new listing if you want to advertise it again.</p> : null}
    </div>
  );
}
