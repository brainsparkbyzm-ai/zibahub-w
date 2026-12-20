import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";
import { countIndexableCountryJobs } from "@/services/indexability";
import { hasIndexableCountryJobSupply } from "@/lib/site-indexability";

export async function generateMetadata() {
  const metadata = pageMeta({ title: "Skilled Trades Jobs in the Netherlands", description: "Find skilled trades jobs in the Netherlands. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities.", path: "/jobs-in-netherlands" });
  try {
    const count = await countIndexableCountryJobs("Netherlands");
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
  const result = await load(() => listJobs({ country: "Netherlands", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;
  return (
    <div className="shell page">
      <header className="jobs-hero"><div className="jobs-hero-copy">
        <p className="kicker jobs-kicker">ZibaHub · Netherlands careers</p>
        <h1 className="page-title">Skilled Trades Jobs in Netherlands</h1>
        <p className="jobs-intro">Find skilled trades jobs in the Netherlands. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities. Check language, qualification recognition and work-permit requirements with employers.</p>
      </div></header>
      <section aria-labelledby="country-trades">
        <h2 id="country-trades">Browse Netherlands jobs by trade</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("Netherlands") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
        </div>
      </section>
      <section className="jobs-results" aria-labelledby="country-latest-jobs">
        <div className="jobs-results-heading"><div>
          <span className="jobs-section-eyebrow">NETHERLANDS OPPORTUNITIES</span>
          <h2 id="country-latest-jobs">Latest jobs in Netherlands</h2>
          <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
        </div>
        <Link className="btn btn-ghost" href={"/jobs?country=" + encodeURIComponent("Netherlands")}>View all Netherlands jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current listings" body="New Netherlands listings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>
      <section className="prose">
        <h2>Explore Netherlands skilled-trades careers</h2>
        <p>Compare the employer, work location, pay currency, qualifications, employment type and application instructions on each listing. Requirements vary by role and location. Confirm right-to-work, licensing and certification requirements directly with the employer or relevant local authority before applying.</p>
      </section>
    </div>
  );
}
