import Link from "next/link";
import { defaultPricing, getJobPricing } from "@/lib/payments";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Employer Company Listing & Featured Job Pricing",
  description: "Pay once to list your company, post standard skilled-trade jobs for free, and optionally promote jobs as Featured or Premium on ZibaHub.",
  path: "/pricing",
});

export default async function PricingPage() {
  const pricing = await getJobPricing().catch(() => defaultPricing);
  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Employer plans</p>
          <h1 className="page-title">Simple pricing for skilled-trade hiring</h1>
          <p className="jobs-intro">One company listing fee. Standard jobs are free for listed companies. Pay only when you want extra visibility for a vacancy.</p>
        </div>
      </header>
      <section className="pricing-grid" aria-label="Employer listing options">
        <article className="card">
          <h2>Company listing</h2>
          <p className="page-title">{money(pricing.COMPANY, pricing.currency)}</p>
          <p>One-time company page activation. Your company and pending standard jobs publish automatically after Stripe confirms payment.</p>
          <ul>
            <li>Public company profile</li>
            <li>Unlimited standard job posts under the active company listing</li>
            <li>Private certificates, licences, insurance and registration uploads</li>
          </ul>
          <Link className="btn btn-amber" href="/sign-up?role=EMPLOYER">List your company</Link>
        </article>
        <article className="card">
          <h2>Standard job posts</h2>
          <p className="page-title">{money(pricing.FREE, pricing.currency)}</p>
          <p>Standard job listings are included once your company listing is active.</p>
          <ul>
            <li>Post vacancies without a per-job fee</li>
            <li>Include salary, role details and application route</li>
            <li>Attach job-specific certificates and documents privately</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up?role=EMPLOYER">Create employer account</Link>
        </article>
        <article className="card">
          <h2>Featured</h2>
          <p className="page-title">{money(pricing.FEATURED, pricing.currency)}</p>
          <p>One-time upgrade for an active vacancy to increase its search visibility.</p>
          <ul>
            <li>Applied to a selected job</li>
            <li>One-time checkout, not recurring</li>
            <li>Moves above standard listings</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up?role=EMPLOYER">Feature a job</Link>
        </article>
        <article className="card">
          <h2>Premium</h2>
          <p className="page-title">{money(pricing.PREMIUM, pricing.currency)}</p>
          <p>Top-tier one-time promotion for employers who want stronger visibility.</p>
          <ul>
            <li>Applied to a selected job</li>
            <li>One-time checkout, not recurring</li>
            <li>Highest placement tier in job results</li>
          </ul>
          <Link className="btn btn-amber" href="/sign-up?role=EMPLOYER">Choose Premium</Link>
        </article>
      </section>
      <section className="prose">
        <h2>How it works</h2>
        <ol>
          <li>Create an employer account and verify the email address.</li>
          <li>Complete the company profile and upload optional business documents.</li>
          <li>Pay the company listing fee through secure Stripe checkout.</li>
          <li>Stripe confirms the payment; the company page and its valid pending jobs publish automatically.</li>
          <li>Post standard jobs for free, then choose Featured or Premium for individual vacancies when extra reach is useful.</li>
        </ol>
        <p>Prices are loaded from ZibaHub&apos;s current admin settings and may change. The amount and currency shown at checkout are the amounts submitted for payment, and all payments are confirmed by Stripe webhooks before access or visibility is granted.</p>
        <p><Link href="/post-job">Start posting</Link> · <Link href="/for-employers">Employer information</Link> · <Link href="/employer/billing" prefetch={false}>Existing employer? Manage billing</Link></p>
      </section>
    </div>
  );
}
