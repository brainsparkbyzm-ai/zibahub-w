import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";
import { countIndexableCountryJobs } from "@/services/indexability";
import { hasIndexableCountryJobSupply } from "@/lib/site-indexability";

export async function generateMetadata() {
  const metadata = pageMeta({ title: "Skilled Trades Jobs in the USA | Electrician & Welder", description: "Find US trade jobs for electricians, plumbers, welders, HVAC technicians and construction workers. Compare locations, pay, licensing and application details.", path: "/jobs-in-usa" });
  try {
    const count = await countIndexableCountryJobs("United States");
    return hasIndexableCountryJobSupply(count)
      ? metadata
      : { ...metadata, robots: { index: false, follow: true } };
  } catch {
    return { ...metadata, robots: { index: false, follow: true } };
  }
}

const trades = [
  ["Electrician jobs", "electrician"],
  ["HVAC jobs", "hvac"],
  ["Plumber jobs", "plumber"],
  ["Welder jobs", "welder"],
  ["Carpenter jobs", "carpenter"],
  ["Construction jobs", "construction"],
];

export default async function CountryJobsPage() {
  const result = await load(() => listJobs({ country: "United States", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;
  return (
    <div className="shell page">
      <header className="jobs-hero"><div className="jobs-hero-copy">
        <p className="kicker jobs-kicker">ZibaHub · USA careers</p>
        <h1 className="page-title">Skilled Trades Jobs Across the USA</h1>
        <p className="jobs-intro">Find skilled trades jobs across the United States. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities. Browse opportunities across US states and cities.</p>
      </div></header>
      <section aria-labelledby="country-trades">
        <h2 id="country-trades">Browse USA jobs by trade</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("United States") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
        </div>
      </section>
      <section className="jobs-results" aria-labelledby="country-latest-jobs">
        <div className="jobs-results-heading"><div>
          <span className="jobs-section-eyebrow">USA OPPORTUNITIES</span>
          <h2 id="country-latest-jobs">Latest skilled-trades jobs in the USA</h2>
          <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
        </div>
        <Link className="btn btn-ghost" href={"/jobs?country=" + encodeURIComponent("United States")}>View all USA jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current listings" body="New USA listings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>
      <section className="prose">
        <h2>Explore USA skilled-trades careers</h2>
        <p>Compare the employer, work location, pay currency, qualifications, employment type and application instructions on each listing. Requirements vary by role and location. Confirm right-to-work, licensing and certification requirements directly with the employer or relevant local authority before applying.</p>
      </section>
      <section className="prose" aria-labelledby="usa-job-search-guide">
        <h2 id="usa-job-search-guide">How to compare skilled-trade jobs in the United States</h2>
        <p>Trade work can differ substantially between states, cities and employers. Before applying, compare the exact worksite, shift pattern, employment type, expected travel, tools supplied and whether the role is residential, commercial, industrial or maintenance-focused. Read the full vacancy rather than relying on the job title alone.</p>
        <h3>Qualifications, safety and pay</h3>
        <p>Electrical, plumbing, HVAC and other regulated work may have state or local licensing rules. Ask which licence, registration, apprenticeship hours or safety credentials are required for the specific duties and location. Compare salary or hourly pay on the same basis, and check whether overtime, benefits, per diem or travel costs are included.</p>
        <h3>Prepare before you apply</h3>
        <ul>
          <li>Tailor your resume to the trade, equipment, systems and project types named in the vacancy.</li>
          <li>List current certifications, relevant training, apprenticeship experience and verifiable work history.</li>
          <li>Confirm the employer, work location, application route and whether the vacancy is still open.</li>
          <li>Never pay an unverified recruiter for a promise of a job or guaranteed placement.</li>
        </ul>
        <p>Plan your next step with the <Link href="/trades">trade directory</Link>, compare available <Link href="/training">training courses</Link>, explore <Link href="/apprenticeships">apprenticeship pathways</Link> and review the <Link href="/salaries">salary context</Link>. These resources help with research; always confirm current requirements with the employer and the relevant state or local authority.</p>
      </section>
    </div>
  );
}
