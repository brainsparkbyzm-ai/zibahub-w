import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Skilled Trades Jobs in North Bay, Ontario",
  description: "Browse active North Bay, Ontario job openings in welding, millwright, refrigeration, HVAC and electrical trades. Check current employer, site, pay and application details.",
  path: "/jobs-in-north-bay-ontario",
});

const tradeLinks = [
  ["Welder jobs", "welder"],
  ["Electrician jobs", "electrician"],
  ["HVAC jobs", "hvac"],
  ["Millwright and maintenance jobs", "industrial-maintenance"],
];

export default async function NorthBayJobsPage() {
  const result = await load(() => listJobs({ country: "Canada", city: "North Bay", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · North Bay, Ontario</p>
          <h1 className="page-title">Skilled Trades Jobs in North Bay, Ontario</h1>
          <p className="jobs-intro">Explore current skilled-trade openings in North Bay, including welding, millwright, refrigeration and electrical work. Compare the listed worksite, employer requirements, pay details, shift and application route before applying.</p>
        </div>
      </header>

      <section aria-labelledby="north-bay-trades">
        <h2 id="north-bay-trades">Browse North Bay jobs by trade</h2>
        <div className="chips">
          {tradeLinks.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=Canada&city=North%20Bay&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
        </div>
      </section>

      <section className="jobs-results" aria-labelledby="north-bay-latest">
        <div className="jobs-results-heading">
          <div>
            <span className="jobs-section-eyebrow">NORTH BAY OPPORTUNITIES</span>
            <h2 id="north-bay-latest">Latest jobs in North Bay</h2>
            <p><strong>{total}</strong> active skilled-trade listings currently available on ZibaHub</p>
          </div>
          <Link className="btn btn-ghost" href="/jobs?country=Canada&city=North%20Bay">View all North Bay jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current North Bay listings" body="New North Bay openings will appear here as source-verified roles become available. Browse all Canadian jobs or check back soon." href="/jobs-in-canada" action="Browse Canada jobs" />
        )}
      </section>

      <section className="prose">
        <h2>What to check when applying in North Bay</h2>
        <p>Local vacancies can differ in the equipment, systems, worksite and qualifications they require. A millwright role may ask for industrial maintenance experience, while a refrigeration or HVAC position may require specific licences or credentials. Read each employer's vacancy carefully and confirm whether the job is at a local facility, requires travel or includes shift work.</p>
        <p>For regulated work, verify the applicable Ontario certification and safety requirements before accepting duties. Compare the stated pay period, overtime, benefits, work schedule and application instructions. ZibaHub only displays listings that meet its active-job filters; the original employer remains the source for final vacancy and hiring details.</p>
        <p>Explore more opportunities in <Link href="/jobs-in-canada">Canada</Link>, browse the <Link href="/trades">trade directory</Link> or compare available <Link href="/salaries">salary information</Link>.</p>
      </section>
    </div>
  );
}
