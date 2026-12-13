import Link from "next/link";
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
    <div className="zh-country-map-art" aria-hidden="true">
      <svg viewBox="0 0 340 390" role="presentation">
        <defs>
          <linearGradient id="zh-uk-map-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F9D89C" />
            <stop offset="1" stopColor="#B98538" />
          </linearGradient>
        </defs>
        <path d="M170 20 150 31 155 48 140 59 149 77 133 91 142 109 126 125 137 143 123 158 139 178 132 199 148 213 139 232 154 248 151 270 167 286 161 304 176 322 189 307 185 289 201 272 194 251 208 234 197 215 211 196 199 177 211 158 196 140 208 121 192 101 207 82 190 65 198 44 181 33Z" fill="url(#zh-uk-map-fill)" stroke="#FCE8C7" strokeWidth="3" />
        <path d="M80 254 64 262 69 277 57 286 67 302 62 317 76 326 91 318 89 302 101 289 94 273Z" fill="url(#zh-uk-map-fill)" stroke="#FCE8C7" strokeWidth="3" />
        <path d="M228 332 218 338 221 350 232 353 241 345 237 334Z" fill="url(#zh-uk-map-fill)" stroke="#FCE8C7" strokeWidth="2" />
        <g fill="#F97316" stroke="#FFE8C7" strokeWidth="3">
          <circle cx="177" cy="75" r="8" /><circle cx="163" cy="139" r="8" /><circle cx="180" cy="192" r="8" />
          <circle cx="164" cy="244" r="8" /><circle cx="183" cy="286" r="8" /><circle cx="80" cy="293" r="8" />
        </g>
      </svg>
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
