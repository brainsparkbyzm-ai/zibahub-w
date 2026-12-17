import Link from "next/link";
import { defaultPricing, getJobPricing } from "@/lib/payments";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Employer Job Posting & Promotion Pricing",
  description: "Compare free job posting with one-time Featured and Premium visibility upgrades on ZibaHub. See current prices before you sign up.",
  path: "/pricing",
});

export default async function PricingPage() {
  const pricing = await getJobPricing().catch(() => defaultPricing);
  return (
    <main className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Employer plans</p>
          <h1 className="page-title">Straightforward pricing for skilled-trade hiring</h1>
          <p className="jobs-intro">Create a company listing with a one-time fee. Standard job posts are free for a listed company; Featured and Premium are optional one-time upgrades.</p>
        </div>
      </header>

      <section className="pricing-grid" aria-label="Employer job posting options">
        <article className="card">
          <h2>Free</h2>
          <p className="page-title">{money(pricing.FREE, pricing.currency)}</p>
          <p>Submit a genuine skilled-trade vacancy for review and publication.</p>
          <ul>
            <li>Employer account and company profile</li>
            <li>Job submission for moderation</li>
            <li>Standard public job listing when approved</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up">Start free</Link>
        </article>
        <article className="card">
          <h2>Featured</h2>
          <p className="page-title">{money(pricing.FEATURED, pricing.currency)}</p>
          <p>One-time payment to upgrade an eligible published job to Featured visibility.</p>
          <ul>
            <li>Applied to a selected job</li>
            <li>One-time checkout, not a recurring subscription</li>
            <li>Upgrade any active job after company listing payment</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up">Create employer account</Link>
        </article>
        <article className="card">
          <h2>Premium</h2>
          <p className="page-title">{money(pricing.PREMIUM, pricing.currency)}</p>
          <p>One-time payment to upgrade an eligible published job to Premium visibility.</p>
          <ul>
            <li>Applied to a selected job</li>
            <li>One-time checkout, not a recurring subscription</li>
            <li>Upgrade any active job after company listing payment</li>
          </ul>
          <Link className="btn btn-amber" href="/sign-up">Get started</Link>
        </article>
      </section>

      <section className="prose">
        <h2>How employer upgrades work</h2>
        <ol>
          <li>Create an employer account and submit your company profile.</li>
          <li>Submit a genuine vacancy with accurate role, location and application details.</li>
          <li>Company page and all valid pending jobs publish automatically when payment is confirmed.</li>
          <li>Choose Featured or Premium from your employer billing area and complete secure checkout. Stripe confirmation applies the promotion automatically.</li>
        </ol>
        <p>Prices are loaded from ZibaHub's current site settings and may change. The amount and currency shown at checkout are the amounts submitted for payment. A payment is only marked successful after confirmation from the payment provider.</p>
        <p><Link href="/for-employers">Employer information</Link> · <Link href="/employer/billing">Existing employer? Manage billing</Link></p>
      </section>
    </main>
  );
}
