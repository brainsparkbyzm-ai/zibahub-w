import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";
import { countIndexableCountryJobs } from "@/services/indexability";
import { hasIndexableCountryJobSupply } from "@/lib/site-indexability";

export async function generateMetadata() {
  const metadata = pageMeta({
  title: "Skilled Trades & Engineering Jobs in New Zealand",
  description: "Find source-verified skilled trades, engineering, manufacturing and maintenance jobs across New Zealand. Explore electricians, fitters, welders, construction and technical roles.",
  path: "/jobs-in-new-zealand",
});
  try {
    const count = await countIndexableCountryJobs("New Zealand");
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

const regions = [
  "Auckland", "Wellington", "Canterbury", "Waikato", "Bay of Plenty",
  "Otago", "Manawatū-Whanganui", "Hawke's Bay", "Northland", "Southland",
];

export default async function NewZealandJobsPage() {
  const result = await load(() => listJobs({ country: "New Zealand", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · New Zealand careers</p>
          <h1 className="page-title">Skilled Trades & Engineering Jobs in New Zealand</h1>
          <p className="jobs-intro">Explore current source-verified trade, engineering, manufacturing, facilities and technical roles. Check each vacancy for employer, worksite, pay period, registration, licences and work-authorisation requirements.</p>
        </div>
      </header>

      <section aria-labelledby="nz-trades">
        <h2 id="nz-trades">Browse skilled trades in New Zealand</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("New Zealand") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
          <Link className="chip" href="/jobs?country=New%20Zealand&sector=engineering">Engineering jobs</Link>
          <Link className="chip" href="/jobs?country=New%20Zealand&sector=manufacturing">Manufacturing jobs</Link>
          <Link className="chip" href="/jobs?country=New%20Zealand&sector=warehousing">Warehouse jobs</Link>
          <Link className="chip" href="/jobs?country=New%20Zealand&sector=maintenance">Maintenance jobs</Link>
        </div>
      </section>

      <section aria-labelledby="nz-regions">
        <h2 id="nz-regions">Explore jobs by region</h2>
        <div className="chips">
          {regions.map((region) => (
            <Link className="chip" key={region} href={"/jobs?country=" + encodeURIComponent("New Zealand") + "&region=" + encodeURIComponent(region)}>{region}</Link>
          ))}
        </div>
      </section>

      <section className="jobs-results" aria-labelledby="nz-latest-jobs">
        <div className="jobs-results-heading">
          <div>
            <span className="jobs-section-eyebrow">NEW ZEALAND OPPORTUNITIES</span>
            <h2 id="nz-latest-jobs">Latest jobs in New Zealand</h2>
            <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
          </div>
          <Link className="btn btn-ghost" href={"/jobs?country=" + encodeURIComponent("New Zealand")}>View all New Zealand jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current New Zealand listings" body="New source-verified New Zealand openings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>

      <section className="prose">
        <h2>Check New Zealand trade and work requirements</h2>
        <p>Registration, occupational licensing and recognition requirements vary by trade. Confirm the employer's required licences, qualifications, worksite, pay period and work rights in the original vacancy before applying or relocating.</p>
      </section>
    </div>
  );
}
