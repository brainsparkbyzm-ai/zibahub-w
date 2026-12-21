import Link from "next/link";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { employerMarketCountries, getEmployerMarketPricing } from "@/lib/employer-pricing";

export const metadata = pageMeta({
  title: "Affordable Employer Pricing for Skilled-Trades Hiring",
  description: "Compare ZibaHub's country-specific employer listing, job promotion and recruiter membership prices across seven skilled-trades markets.",
  path: "/pricing",
});

export default function PricingPage() {
  const markets = employerMarketCountries.map((country) => getEmployerMarketPricing(country));

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Employer plans</p>
          <h1 className="page-title">Straightforward pricing for skilled-trades hiring</h1>
          <p className="jobs-intro">Start with one company listing, promote individual vacancies when needed, or choose a monthly recruiter package. Candidate job search stays free.</p>
        </div>
      </header>

      <section className="pricing-grid" aria-label="Employer pricing options">
        <article className="card">
          <h2>Company listing</h2>
          <p className="page-title">From US$39</p>
          <p>One-time company activation. Publish your verified company profile and post standard jobs without a per-job fee.</p>
          <ul>
            <li>Public employer profile</li>
            <li>Standard job posts included</li>
            <li>Private company document uploads</li>
          </ul>
          <Link className="btn btn-amber" href="/sign-up?role=EMPLOYER">List your company</Link>
        </article>
        <article className="card">
          <h2>Featured job</h2>
          <p className="page-title">From US$59</p>
          <p>One-time promotion for a selected active vacancy.</p>
          <ul>
            <li>Featured placement in job results</li>
            <li>One selected vacancy</li>
            <li>No recurring charge</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up?role=EMPLOYER">Promote a job</Link>
        </article>
        <article className="card">
          <h2>Premium job</h2>
          <p className="page-title">From US$89</p>
          <p>Highest one-time job placement tier available on ZibaHub.</p>
          <ul>
            <li>Premium placement above Featured jobs</li>
            <li>One selected vacancy</li>
            <li>No recurring charge</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up?role=EMPLOYER">Choose Premium</Link>
        </article>
        <article className="card">
          <h2>Featured employer profile</h2>
          <p className="page-title">From US$49</p>
          <p>Sponsored placement at the top of the employer directory for 30 days.</p>
          <ul>
            <li>Clear Sponsored label for candidates</li>
            <li>Prominent employer directory placement</li>
            <li>30-day placement with automatic expiry</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up?role=EMPLOYER">Feature your profile</Link>
        </article>
        <article className="card">
          <h2>Training course promotion</h2>
          <p className="page-title">From US$39</p>
          <p>Promote an approved company-owned training course to relevant trade candidates for 30 days.</p>
          <ul>
            <li>Only published, reviewed courses</li>
            <li>Visible Sponsored training label</li>
            <li>Automatic expiry</li>
          </ul>
          <Link className="btn btn-ghost" href="/sign-up?role=EMPLOYER">Promote a course</Link>
        </article>
        <article className="card">
          <h2>Recruiter membership</h2>
          <p className="page-title">From US$79 / month</p>
          <p>For repeat hiring teams that want a predictable monthly promotion allowance.</p>
          <ul>
            <li>5 Featured job upgrades each billing month</li>
            <li>Use credits on your own active vacancies</li>
            <li>Manage or cancel through Stripe billing portal</li>
          </ul>
          <Link className="btn btn-amber" href="/sign-up?role=EMPLOYER">Join as a recruiter</Link>
        </article>
      </section>

      <section className="prose">
        <h2>Country-specific launch pricing</h2>
        <p>Prices are shown in each market's local currency. They are introductory pilot rates and are deliberately below the established job-board examples we reviewed; ZibaHub does not promise a set number of applicants or hires.</p>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Market</th><th>Company listing</th><th>Featured job</th><th>Premium job</th><th>Profile / 30 days</th><th>Course / 30 days</th><th>Recruiter / month</th></tr></thead>
            <tbody>
              {markets.map((market) => (
                <tr key={market.country}>
                  <th scope="row">{market.country}</th>
                  <td>{money(market.COMPANY, market.currency)}</td>
                  <td>{money(market.FEATURED, market.currency)}</td>
                  <td>{money(market.PREMIUM, market.currency)}</td>
                  <td>{money(market.SPONSORED_PLACEMENT, market.currency)}</td>
                  <td>{money(market.TRAINING_PROMOTION, market.currency)}</td>
                  <td>{money(market.RECRUITER_MONTHLY, market.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2>How payment works</h2>
        <ol>
          <li>Create an employer account and verify your email address.</li>
          <li>Complete your company profile and select the country where the vacancy is based.</li>
          <li>Review the local-currency price before continuing to Stripe Checkout.</li>
          <li>Your company listing, job upgrade or recruiter credits activate only after Stripe confirms payment through a verified webhook.</li>
        </ol>
        <p>Taxes, where applicable, are shown by the payment provider if enabled for the account and transaction. Prices may change during the pilot; the final checkout amount is the amount you authorize.</p>
        <p><Link href="/post-job">Start posting</Link> · <Link href="/for-employers">Employer information</Link> · <Link href="/employer/billing" prefetch={false}>Manage billing</Link></p>
      </section>
    </div>
  );
}
