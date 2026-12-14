import Link from "next/link";
import Image from "next/image";
import { listJobs } from "@/services/jobs";
import { salaryBands } from "@/services/content";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Skilled Trades Jobs in the UK | ZibaHub",
  description: "Explore published electrician, HVAC, plumbing, welding, carpentry and construction jobs across the United Kingdom.",
  path: "/jobs-in-uk",
});

const trades = [
  ["Electrician jobs", "electrician"],
  ["HVAC jobs", "hvac-technician"],
  ["Plumber jobs", "plumber"],
  ["Welder jobs", "welder"],
  ["Carpenter jobs", "carpenter"],
  ["Construction jobs", "construction-worker"],
];

function UnitedKingdomMap() {
  return (
    <div className="zh-country-map-art">
      <Image src="/brand/uk-map.webp" alt="Map of the United Kingdom" width={360} height={399} priority />
      <span>UNITED KINGDOM</span>
    </div>
  );
}

export default async function CountryJobsPage() {
  const result = await load(() => Promise.all([
    listJobs({ country: "United Kingdom", page: "1" }),
    salaryBands({ country: "United Kingdom" }),
  ]));
  const jobs = result.ok ? result.data[0].jobs : [];
  const total = result.ok ? result.data[0].total : 0;
  const salaryRecordCount = result.ok ? result.data[1].length : 0;
  const cities = [...new Set(jobs.map((job) => job.city).filter((city): city is string => Boolean(city)))].slice(0, 6);
  const featuredJobs = jobs.slice(0, 3);
  const moreJobs = jobs.slice(3);

  return (
    <div className="shell page zh-country-hub">
      <header className="zh-country-hero">
        <div className="zh-country-hero-copy">
          <p className="kicker">ZibaHub · United Kingdom careers</p>
          <h1 className="page-title">Skilled Trade Jobs in <em>United Kingdom</em></h1>
          <p>Discover published trade opportunities across England, Scotland, Wales and Northern Ireland. Explore current roles, compare the details and follow the application instructions provided by each employer.</p>
          <div className="zh-country-stats">
            <span><strong>{total.toLocaleString()}</strong><small>Active job listings</small></span>
            <span><strong>{salaryRecordCount.toLocaleString()}</strong><small>Published salary records</small></span>
          </div>
          {cities.length ? (
            <nav className="zh-country-city-links" aria-label="Cities with current UK listings">
              {cities.map((city) => <Link key={city} href={`/jobs?country=${encodeURIComponent("United Kingdom")}&city=${encodeURIComponent(city)}`}>{city}</Link>)}
            </nav>
          ) : null}
        </div>
        <UnitedKingdomMap />
      </header>

      <section className="zh-country-trade-links" aria-labelledby="country-trade-title">
        <div className="zh-section-heading"><h2 id="country-trade-title">Browse United Kingdom jobs by trade</h2><p>Choose an occupation to narrow the live job search.</p></div>
        <div className="zh-country-trade-chips">
          {trades.map(([label, trade]) => <Link className="chip" key={trade} href={`/jobs?country=${encodeURIComponent("United Kingdom")}&trade=${encodeURIComponent(trade)}`}>{label} <span aria-hidden="true">→</span></Link>)}
        </div>
      </section>

      <section className="zh-country-featured-jobs" aria-labelledby="country-featured-jobs-title">
        <div className="zh-section-heading">
          <div><span className="zh-guide-label">UNITED KINGDOM OPPORTUNITIES</span><h2 id="country-featured-jobs-title">Featured UK Trade Jobs</h2></div>
          <Link href={`/jobs?country=${encodeURIComponent("United Kingdom")}`}>View all UK jobs →</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : featuredJobs.length ? (
          <div className="zh-country-featured-list"><JobList jobs={featuredJobs} /></div>
        ) : (
          <EmptyState title="No current UK listings" body="New United Kingdom listings will appear here as employers publish active roles." href="/jobs" action="Browse all jobs" />
        )}
      </section>

      {moreJobs.length ? (
        <section className="zh-country-more-jobs">
          <div className="zh-section-heading"><h2>More current UK opportunities</h2><p>Additional listings from the current results page.</p></div>
          <JobList jobs={moreJobs} />
        </section>
      ) : null}

      <section className="zh-country-career-note">
        <span className="zh-guide-label">CAREER RESEARCH</span>
        <h2>Compare roles before you apply</h2>
        <p>Review the employer, work location, pay currency, qualifications, employment type and application instructions on each listing. Requirements vary by occupation and worksite; confirm current right-to-work, licensing and certification rules with the employer or relevant UK authority.</p>
        <div><Link href="/trades">Explore trade profiles →</Link><Link href="/apprenticeships">Browse apprenticeships →</Link><Link href="/salaries?country=United%20Kingdom">View UK salary records →</Link></div>
      </section>
    </div>
  );
}
