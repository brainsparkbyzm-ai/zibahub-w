import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Hire Skilled Tradespeople | Employer Recruitment",
  description: "List your company, publish skilled-trade job vacancies and upload business certificates on ZibaHub.",
  path: "/for-employers",
});

export default function ForEmployersPage() {
  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Employer solutions</p>
          <h1 className="page-title">Hire skilled tradespeople with ZibaHub</h1>
          <p className="jobs-intro">Create one employer account to publish your company page, post standard vacancies and manage candidates across electrical, HVAC, plumbing, welding, construction and related trades.</p>
        </div>
      </header>

      <section className="card" aria-labelledby="employer-start">
        <h2 id="employer-start">Start hiring in a few steps</h2>
        <ol>
          <li>Create a separate employer account and verify its email address.</li>
          <li>Complete your company profile and upload optional certificates, licences, insurance or registration papers.</li>
          <li>Pay the one-time company listing fee through secure checkout.</li>
          <li>Your company page and valid pending jobs publish automatically after payment confirmation. No manual approval queue.</li>
          <li>Post standard jobs for free. Choose Featured or Premium for individual vacancies when extra visibility is useful.</li>
        </ol>
        <div className="row" style={{ marginTop: 14, alignItems: "center" }}>
          <Link className="btn btn-amber" href="/post-job">Get started</Link>
          <Link className="btn btn-ghost" href="/pricing">View employer pricing</Link>
          <Link href="/employer/profile" prefetch={false}>Already registered? Complete company profile</Link>
        </div>
      </section>

      <section aria-labelledby="employer-quality">
        <h2 id="employer-quality">What to include in a strong vacancy</h2>
        <ul>
          <li>Exact trade, job title, work location and employment type.</li>
          <li>Required experience, licences, tickets or certifications for that jurisdiction.</li>
          <li>Pay range and pay period where possible, plus hours, overtime and travel expectations.</li>
          <li>Clear responsibilities, safety expectations and a working application destination.</li>
        </ul>
      </section>

      <section aria-labelledby="employer-membership">
        <h2 id="employer-membership">Recruitment packages</h2>
        <p>
          Pay once to activate your public company listing, then post standard skilled-trade jobs for free. Optional one-time Featured and Premium upgrades are available when you want extra visibility for an active vacancy.
        </p>
        <p><Link href="/pricing">View employer pricing</Link> · <Link href="/post-job">Start employer registration</Link></p>
      </section>
    </div>
  );
}
