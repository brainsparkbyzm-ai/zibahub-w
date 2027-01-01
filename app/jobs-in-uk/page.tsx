import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";
import { countIndexableCountryJobs } from "@/services/indexability";
import { hasIndexableCountryJobSupply } from "@/lib/site-indexability";

export async function generateMetadata() {
  const metadata = pageMeta({ title: "Skilled Trades Jobs in the UK | Electrician & Welder", description: "Find UK trade jobs for electricians, plumbers, welders, HVAC technicians and construction workers. Compare locations, pay, qualifications and application details.", path: "/jobs-in-uk" });
  try {
    const count = await countIndexableCountryJobs("United Kingdom");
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
  const result = await load(() => listJobs({ country: "United Kingdom", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;
  return (
    <div className="shell page">
      <header className="jobs-hero"><div className="jobs-hero-copy">
        <p className="kicker jobs-kicker">ZibaHub · United Kingdom careers</p>
        <h1 className="page-title">Skilled Trades Jobs Across the UK</h1>
        <p className="jobs-intro">Find skilled trades jobs across the United Kingdom. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities. Browse opportunities across England, Scotland, Wales and Northern Ireland.</p>
      </div></header>
      <section aria-labelledby="country-trades">
        <h2 id="country-trades">Browse United Kingdom jobs by trade</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("United Kingdom") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
        </div>
      </section>
      <section className="jobs-results" aria-labelledby="country-latest-jobs">
        <div className="jobs-results-heading"><div>
          <span className="jobs-section-eyebrow">UNITED KINGDOM OPPORTUNITIES</span>
          <h2 id="country-latest-jobs">Latest skilled-trades jobs in the UK</h2>
          <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
        </div>
        <Link className="btn btn-ghost" href={"/jobs?country=" + encodeURIComponent("United Kingdom")}>View all United Kingdom jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current listings" body="New United Kingdom listings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>
      <section className="prose">
        <h2>Explore United Kingdom skilled-trades careers</h2>
        <p>Compare the employer, work location, pay currency, qualifications, employment type and application instructions on each listing. Requirements vary by role and location. Confirm right-to-work, licensing and certification requirements directly with the employer or relevant local authority before applying.</p>
      </section>
      <section className="prose" aria-labelledby="uk-job-search-guide">
        <h2 id="uk-job-search-guide">How to compare skilled-trade jobs across the UK</h2>
        <p>Skilled-trade vacancies can vary across England, Scotland, Wales and Northern Ireland. Compare the exact worksite, travel expectations, shift pattern, employment type and whether the work is domestic, commercial, industrial or facilities maintenance. Read the vacancy details carefully, including who the employer is and how applications are handled.</p>
        <h3>Check qualifications and site requirements</h3>
        <p>Requirements depend on the occupation and the work being carried out. Some roles ask for specific trade qualifications, recognised cards, safety training, experience with particular systems or evidence of an apprenticeship. Check whether a qualification or card is required for the advertised duties and location; do not assume that one certificate covers every type of work.</p>
        <h3>Make a stronger application</h3>
        <ul>
          <li>Show the trade tasks, tools, equipment and systems you have actually worked with.</li>
          <li>Include relevant qualifications, safety training, apprenticeship experience and recent projects.</li>
          <li>Check the stated pay period, overtime, benefits, hours, travel and employment status.</li>
          <li>Confirm the vacancy is active and apply through the employer's stated route.</li>
        </ul>
        <p>Explore the <Link href="/trades">trade directory</Link>, compare <Link href="/training">training and certification options</Link>, browse <Link href="/apprenticeships">apprenticeships</Link> and use the <Link href="/salaries">salary directory</Link> for additional career research. For regulated work, verify current requirements with the relevant UK authority or professional body.</p>
      </section>
    </div>
  );
}
