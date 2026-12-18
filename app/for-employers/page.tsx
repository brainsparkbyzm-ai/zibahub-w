import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Hire Skilled Tradespeople | Employer Recruitment",
  description: "Create a ZibaHub employer profile and submit electrician, HVAC, plumbing, welding and construction vacancies for review.",
  path: "/for-employers",
});

export default function ForEmployersPage() {
  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Employer solutions</p>
          <h1 className="page-title">Hire skilled tradespeople with ZibaHub</h1>
          <p className="jobs-intro">ZibaHub is building a focused careers platform for employers hiring across electrical, HVAC, plumbing, welding, construction, maintenance and related trades. Set up your company profile and submit genuine vacancies for review.</p>
        </div>
      </header>

      <section className="card" aria-labelledby="employer-start">
        <h2 id="employer-start">Get your company started</h2>
        <ol>
          <li>Create an employer account and provide your company details.</li>
          <li>Complete your company profile with your website, location and hiring information.</li>
          <li>Submit a vacancy with a clear role, trade, location, pay details where available and a working application route.</li>
          <li>Company profiles and vacancies may require moderation before they appear publicly.</li>
        </ol>
        <p>
          <Link className="btn btn-amber" href="/sign-up">Create employer account</Link>
          {" "}
          <Link href="/employer/profile" prefetch={false}>Already registered? Complete company profile</Link>
        </p>
      </section>

      <section aria-labelledby="employer-why">
        <h2 id="employer-why">Built around skilled-trade hiring</h2>
        <ul>
          <li>Trade-focused categories for roles such as electrician, HVAC technician, plumber and welder.</li>
          <li>Company profile fields for website, location, company size and description.</li>
          <li>Job submission through an employer account, with a review step before public publication.</li>
          <li>Public employer and vacancy pages to help candidates understand the opportunity.</li>
        </ul>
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
          Start with a free job submission. Featured and Premium visibility upgrades are
          available as one-time payments for eligible published jobs. See the current
          configured prices and how approval works on our public pricing page.
        </p>
        <p><Link href="/pricing">View employer pricing</Link> · <Link href="/sign-up">Start employer registration</Link></p>
      </section>
    </div>
  );
}
