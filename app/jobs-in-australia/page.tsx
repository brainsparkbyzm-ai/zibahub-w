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
  title: "Skilled Trades & Engineering Jobs in Australia",
  description: "Find source-verified skilled trades, engineering, manufacturing and maintenance jobs across Australia. Browse electricians, fitters, welders, HVAC, construction and technical roles.",
  path: "/jobs-in-australia",
});
  try {
    const count = await countIndexableCountryJobs("Australia");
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

const states = [
  "New South Wales", "Victoria", "Queensland", "Western Australia",
  "South Australia", "Tasmania", "Australian Capital Territory", "Northern Territory",
];

export default async function AustraliaJobsPage() {
  const result = await load(() => listJobs({ country: "Australia", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Australia careers</p>
          <h1 className="page-title">Skilled Trades & Engineering Jobs in Australia</h1>
          <p className="jobs-intro">Explore current source-verified trade, engineering, manufacturing, facilities and technical roles. Check each listing for employer, location, pay period, licences, tickets, visa and work-authorisation details.</p>
        </div>
      </header>

      <section aria-labelledby="australia-trades">
        <h2 id="australia-trades">Browse skilled trades in Australia</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("Australia") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
          <Link className="chip" href="/jobs?country=Australia&sector=engineering">Engineering jobs</Link>
          <Link className="chip" href="/jobs?country=Australia&sector=manufacturing">Manufacturing jobs</Link>
          <Link className="chip" href="/jobs?country=Australia&sector=warehousing">Warehouse jobs</Link>
          <Link className="chip" href="/jobs?country=Australia&sector=maintenance">Maintenance jobs</Link>
        </div>
      </section>

      <section aria-labelledby="australia-states">
        <h2 id="australia-states">Explore jobs by state and territory</h2>
        <div className="chips">
          {states.map((state) => (
            <Link className="chip" key={state} href={"/jobs?country=Australia&region=" + encodeURIComponent(state)}>{state}</Link>
          ))}
        </div>
      </section>

      <section className="jobs-results" aria-labelledby="australia-latest-jobs">
        <div className="jobs-results-heading">
          <div>
            <span className="jobs-section-eyebrow">AUSTRALIA OPPORTUNITIES</span>
            <h2 id="australia-latest-jobs">Latest jobs in Australia</h2>
            <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
          </div>
          <Link className="btn btn-ghost" href="/jobs?country=Australia">View all Australia jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current Australia listings" body="New source-verified Australian openings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>

      <section className="prose">
        <h2>Check Australian trade requirements before applying</h2>
        <p>Licensing, high-risk work licences, site tickets and recognition of overseas qualifications depend on the occupation and state or territory. Confirm the exact worksite, employer requirements, pay frequency, relocation support and work rights in the original vacancy. Do not assume one licence or visa arrangement applies to every trade.</p>
      </section>
    </div>
  );
}
