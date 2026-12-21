import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { paymentsConfigured } from "@/lib/payments";
import { getEmployerMarketPricing } from "@/lib/employer-pricing";
import { money, titleCaseEnum } from "@/lib/format";
import { ApiForm } from "@/components/forms/ApiForm";
import { EmptyState } from "@/components/ui/States";

export default async function BillingPage() {
  const user = await getCurrentUser();
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id } }) : null;
  const jobs = user ? await db.job.findMany({ where: { company: { ownerId: user.id }, status: "ACTIVE" }, orderBy: { postedAt: "desc" } }) : [];
  const courses = company ? await db.course.findMany({ where: { companyId: company.id, status: "PUBLISHED" }, orderBy: { title: "asc" } }) : [];
  const payments = user ? await db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }) : [];
  const subscriptions = user ? await db.subscription.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }) : [];
  const subscription = subscriptions.find((item) => item.plan === "RECRUITER_MONTHLY") || null;
  const activeSubscription = Boolean(
    subscription &&
    ["active", "trialing"].includes(subscription.status) &&
    subscription.currentPeriodEnd &&
    subscription.currentPeriodEnd > new Date()
  );
  const ready = paymentsConfigured();
  const pricing = getEmployerMarketPricing(company?.country);
  const featuredRemaining = subscription
    ? Math.max(0, subscription.includedFeaturedPosts - subscription.usedFeaturedPosts)
    : 0;

  return (
    <div>
      <h1 className="page-title">Employer billing &amp; promotions</h1>
      <p>Pay once for individual company/job promotions, or use a monthly recruiter membership for repeat hiring. Standard candidate job search stays free.</p>
      {!ready ? (
        <div className="notice">
          Live checkout is locked until the Stripe account owner completes Stripe onboarding and sets the production readiness flag. No customer payment can be taken while this gate is off.
        </div>
      ) : (
        <p className="notice">Checkout is available. Company listings, job upgrades and recruiter credits activate only after Stripe confirms payment by webhook.</p>
      )}

      {company ? (
        <section className="card" style={{ display: "grid", gap: 10, marginTop: 16, marginBottom: 16 }}>
          <h2>Company listing</h2>
          <p className="row" style={{ alignItems: "center" }}>
            <strong>{company.name}</strong>
            <span className="badge">{titleCaseEnum(company.status)}</span>
          </p>
          {company.status === "PUBLISHED" ? (
            <p>Your company listing is active in {company.country || "your selected market"}. Standard job posts are included.</p>
          ) : (
            <>
              <p>One-time local price: {money(pricing.COMPANY, pricing.currency)}. Payment activates your company page and publishes valid pending jobs.</p>
              {ready ? (
                <ApiForm action="/api/billing/checkout" submitLabel="Pay & publish company">
                  <input type="hidden" name="product" value="COMPANY_LISTING" />
                </ApiForm>
              ) : <Link className="btn btn-line" href="/employer/profile">Complete company profile</Link>}
            </>
          )}
        </section>
      ) : (
        <div className="notice" style={{ marginTop: 16 }}>Complete your <Link href="/employer/profile">company profile</Link> before checkout.</div>
      )}

      {company?.status === "PUBLISHED" ? (
        <section className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          <h2>Featured employer profile</h2>
          <p>Sponsored placement at the top of the employer directory for 30 days. The label remains visible to candidates.</p>
          <p><strong>{money(pricing.SPONSORED_PLACEMENT, pricing.currency)} · 30 days</strong> for {pricing.country}.</p>
          {company.featuredUntil && company.featuredUntil > new Date() ? (
            <p className="badge">Sponsored profile active through {company.featuredUntil.toLocaleDateString("en-US")}</p>
          ) : ready ? (
            <ApiForm action="/api/billing/checkout" submitLabel="Feature my company for 30 days">
              <input type="hidden" name="product" value="COMPANY_FEATURED" />
            </ApiForm>
          ) : <p className="muted">Checkout opens after Stripe onboarding.</p>}
        </section>
      ) : null}

      <section className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
        <h2>Promote training courses</h2>
        <p>Published courses from your company can receive a clearly labelled Sponsored training placement for 30 days. New courses must pass editorial moderation first.</p>
        {courses.length === 0 ? (
          <p>No published training courses yet. <Link href="/employer/training">Submit a course for review</Link>.</p>
        ) : (
          <div className="list">
            {courses.map((course) => {
              const coursePricing = getEmployerMarketPricing(course.country || company?.country);
              return (
                <article key={course.id} className="card" style={{ display: "grid", gap: 8 }}>
                  <strong>{course.title}</strong>
                  <p className="muted">{course.country || company?.country || "United States"} · {money(coursePricing.TRAINING_PROMOTION, coursePricing.currency)} · 30 days</p>
                  {course.featuredUntil && course.featuredUntil > new Date() ? (
                    <p className="badge">Sponsored placement active through {course.featuredUntil.toLocaleDateString("en-US")}</p>
                  ) : ready ? (
                    <ApiForm action="/api/billing/checkout" submitLabel="Promote this course">
                      <input type="hidden" name="product" value="TRAINING" />
                      <input type="hidden" name="courseId" value={course.id} />
                    </ApiForm>
                  ) : <p className="muted">Checkout opens after Stripe onboarding.</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="card" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
        <h2>Recruiter membership</h2>
        <p>5 Featured job upgrades per paid billing month. Credits apply only to your own active standard vacancies; unused credits do not roll over.</p>
        <p><strong>{money(pricing.RECRUITER_MONTHLY, pricing.currency)} / month</strong> for {pricing.country}.</p>
        {activeSubscription && subscription ? (
          <>
            <p className="row" style={{ alignItems: "center" }}>
              <strong>{titleCaseEnum(subscription.status)}</strong>
              <span>{featuredRemaining} of {subscription.includedFeaturedPosts} Featured credits left this period</span>
            </p>
            {subscription.currentPeriodEnd ? <p className="muted">Current billing period ends {subscription.currentPeriodEnd.toLocaleDateString("en-US", { dateStyle: "medium" })}.</p> : null}
            {ready ? <ApiForm action="/api/billing/subscription/portal" submitLabel="Manage or cancel membership" /> : null}
          </>
        ) : (
          <>
            {subscription ? <p className="muted">Latest membership status: {titleCaseEnum(subscription.status)}. Start a new checkout when the previous session has expired or been cancelled.</p> : null}
            {company?.status === "PUBLISHED" && ready ? (
              <ApiForm action="/api/billing/subscription/checkout" submitLabel="Start monthly recruiter membership" />
            ) : (
              <p className="muted">{company?.status !== "PUBLISHED" ? "Publish your company listing first." : "Live payments will open after Stripe onboarding is complete."}</p>
            )}
          </>
        )}
      </section>

      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2>Promote an active job</h2>
        <p>Featured and Premium are one-time upgrades. An active recruiter membership applies available Featured credits automatically before charging.</p>
        {jobs.length === 0 ? (
          <p>There are no active jobs to promote yet. <Link href="/employer/jobs/new">Post your first job</Link>.</p>
        ) : ready ? (
          <ApiForm action="/api/billing/checkout" submitLabel="Continue to secure checkout">
            <label>Job<select name="jobId" required>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title} — {job.country}</option>)}</select></label>
            <label>Promotion<select name="product"><option value="FEATURED">Featured</option><option value="PREMIUM">Premium</option></select></label>
          </ApiForm>
        ) : (
          <p className="muted">Live promotion checkout will be available after Stripe onboarding.</p>
        )}
      </section>

      <h2 style={{ marginTop: 24 }}>Payment history</h2>
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" body="Completed and pending Stripe transactions will appear here." />
      ) : (
        <div className="list">
          {payments.map((payment) => (
            <article key={payment.id} className="card">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <strong>{payment.purpose} · {money(payment.amountCents, payment.currency)}</strong>
                <span className="badge">{titleCaseEnum(payment.status)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
