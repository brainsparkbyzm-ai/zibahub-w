import { requirePageRole } from "@/lib/page-auth";
import { db } from "@/lib/db";
import { getJobPricing, paymentsConfigured } from "@/lib/payments";
import { money } from "@/lib/format";
import { ApiForm } from "@/components/forms/ApiForm";

export default async function BillingPage() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  const pricing = await getJobPricing().catch(() => null);
  const jobs = user ? await db.job.findMany({ where: { status: "ACTIVE", OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }], company: { ownerId: user.id, status: "PUBLISHED" } }, orderBy: { postedAt: "desc" } }) : [];
  const payments = user ? await db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }) : [];
  return (
    <div className="shell page">
      <h1 className="page-title">Billing</h1>
      {!paymentsConfigured() ? <div className="notice">Stripe is not configured. A feature request is recorded for manual review. No payment is marked successful.</div> : <p>Stripe checkout is configured.</p>}
      {pricing ? <p>Free {money(pricing.FREE, pricing.currency)} · Featured {money(pricing.FEATURED, pricing.currency)} · Premium {money(pricing.PREMIUM, pricing.currency)}. Prices come from site settings.</p> : null}
      {jobs.length === 0 ? <div className="notice">You have no live, approved, unexpired jobs eligible for promotion. Publish an eligible job first; then request Featured or Premium placement here.</div> : (
        <ApiForm action="/api/billing/checkout" submitLabel="Request placement">
          <label>Job<select name="jobId" required>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
          <label>Tier<select name="tier"><option value="FEATURED">Featured</option><option value="PREMIUM">Premium</option></select></label>
        </ApiForm>
      )}
      <div className="list">{payments.map((payment) => <article key={payment.id} className="card">{payment.purpose} · {money(payment.amountCents, payment.currency)} · {payment.status}</article>)}</div>
    </div>
  );
}
