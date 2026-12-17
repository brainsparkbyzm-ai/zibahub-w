import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { getJobPricing, paymentsConfigured } from "@/lib/payments";
import { money } from "@/lib/format";
import { ApiForm } from "@/components/forms/ApiForm";

export default async function BillingPage() {
  const user = await getCurrentUser();
  const pricing = await getJobPricing().catch(() => null);
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id } }) : null;
  const jobs = user ? await db.job.findMany({ where: { company: { ownerId: user.id }, status: "ACTIVE" }, orderBy: { postedAt: "desc" } }) : [];
  const payments = user ? await db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }) : [];
  const ready = paymentsConfigured();

  return (
    <div>
      <h1 className="page-title">Company listing & job promotion</h1>
      <p>Pay securely online. After Stripe confirms payment, your company listing and pending jobs publish automatically. No manual approval queue.</p>
      {!ready ? <div className="notice">Online checkout is not active yet. Stripe production credentials and its webhook signing secret must be configured before customers can be charged. No payment is being recorded as successful.</div> : <p className="notice">Secure Stripe checkout is active. Publishing follows verified payment webhooks.</p>}

      {company ? (
        <section className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          <h2>Company listing</h2>
          <p><strong>{company.name}</strong> · {company.status}</p>
          {company.status === "PUBLISHED"
            ? <p>Your company listing is active. You can post standard jobs without another company approval.</p>
            : <><p>One-time company listing fee: {pricing ? money(pricing.COMPANY, pricing.currency) : "Price unavailable"}. Payment activates your company page and publishes all valid pending jobs.</p>
              {ready ? <ApiForm action="/api/billing/checkout" submitLabel="Pay & publish company">
                <input type="hidden" name="product" value="COMPANY_LISTING" />
              </ApiForm> : <Link className="btn btn-line" href="/employer/profile">Complete company profile</Link>}
            </>}
        </section>
      ) : <div className="notice">Complete your <Link href="/employer/profile">company profile</Link> before checkout.</div>}

      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2>Promote a high-paying job</h2>
        <p>Standard jobs remain in normal results. Featured and Premium upgrades move paid listings above standard jobs in search.</p>
        {pricing ? <p>Featured {money(pricing.FEATURED, pricing.currency)} · Premium {money(pricing.PREMIUM, pricing.currency)} · one-time per job.</p> : null}
        {jobs.length === 0 ? <p>There are no active jobs to promote yet. <Link href="/employer/jobs/new">Post your first job</Link>.</p> : ready ? (
          <ApiForm action="/api/billing/checkout" submitLabel="Continue to secure checkout">
            <label>Job<select name="jobId" required>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
            <label>Promotion<select name="product"><option value="FEATURED">Featured</option><option value="PREMIUM">Premium</option></select></label>
          </ApiForm>
        ) : <p>Promotion checkout will be available once Stripe is configured.</p>}
      </section>

      <h2 style={{ marginTop: 24 }}>Payment history</h2>
      <div className="list">{payments.map((payment) => <article key={payment.id} className="card">{payment.purpose} · {money(payment.amountCents, payment.currency)} · {payment.status}</article>)}</div>
    </div>
  );
}
