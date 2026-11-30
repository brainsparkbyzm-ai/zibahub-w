import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Jobs in the UK | Skilled Trades & Apprenticeships", description: "Find skilled trades jobs across the United Kingdom. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities.", path: "/jobs-in-uk" });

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
        <h1 className="page-title">Skilled Trades Jobs in United Kingdom</h1>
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
          <h2 id="country-latest-jobs">Latest jobs in United Kingdom</h2>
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
    </div>
  );
}
