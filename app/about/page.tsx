import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "About ZibaHub",
  description: "Learn how ZibaHub helps skilled-trade professionals discover jobs, apprenticeships, salary information and training across the USA, UK, Canada and Europe.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="shell page zh-directory-page zh-page-about">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">About ZibaHub</p>
          <h1 className="page-title">A clearer route to skilled-trade careers.</h1>
          <p className="jobs-intro">ZibaHub is a careers marketplace focused on skilled trades. It brings job discovery, employer profiles, apprenticeships, training resources and salary context together so people can research their next step in one place.</p>
        </div>
      </header>

      <section className="grid-2">
        <article className="card">
          <h2>For candidates</h2>
          <p>Search opportunities by trade, location, country and work type. Explore career guides, compare available pay information and research apprenticeship or training routes before applying.</p>
          <Link className="btn btn-amber" href="/jobs">Explore jobs</Link>
        </article>
        <article className="card">
          <h2>For employers</h2>
          <p>Build a company profile and submit relevant vacancies for review. Clear job details help candidates understand the work, location, requirements, pay basis and application process.</p>
          <Link className="btn btn-amber" href="/for-employers">Recruit with ZibaHub</Link>
        </article>
      </section>

      <section className="prose">
        <h2>Markets and information</h2>
        <p>ZibaHub is building coverage across the United States, the United Kingdom, Canada and European markets. The directory includes skilled-trade roles and adjacent industries such as hospitality, grocery retail and fitness.</p>
        <p>Job availability, salary data, training details and qualification requirements can change. Listings are not a guarantee that a vacancy remains open or that a credential is recognised in every jurisdiction. Candidates should confirm the original opportunity and local requirements with the employer or relevant authority before making a decision.</p>
        <h2>Our approach</h2>
        <ul>
          <li>Keep job searches focused on the selected trade, industry and location.</li>
          <li>Distinguish sample or illustrative records from verified public opportunities.</li>
          <li>Moderate employer-submitted content before publication.</li>
          <li>Explain the context and limitations of salary and career information.</li>
        </ul>
      </section>
    </div>
  );
}
