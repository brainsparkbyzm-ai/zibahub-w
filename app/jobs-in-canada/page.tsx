import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Jobs in Canada | Skilled Trades & Apprenticeships",
  description: "Find skilled trades jobs in Canada. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities across Canadian provinces.",
  path: "/jobs-in-canada",
});

const provinces = ["Ontario", "British Columbia", "Alberta", "Quebec", "Manitoba", "Saskatchewan", "Nova Scotia", "New Brunswick", "Newfoundland and Labrador", "Prince Edward Island", "Northwest Territories", "Nunavut", "Yukon"];

const trades = [
  ["Electrician jobs in Canada", "electrician"],
  ["HVAC jobs in Canada", "hvac"],
  ["Plumber jobs in Canada", "plumber"],
  ["Welder jobs in Canada", "welder"],
  ["Carpenter jobs in Canada", "carpenter"],
  ["Construction jobs in Canada", "construction"],
];

export default async function CanadaJobsPage() {
  const result = await load(() => listJobs({ country: "Canada", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Canada careers</p>
          <h1 className="page-title">Skilled Trades Jobs in Canada</h1>
          <p className="jobs-intro">Explore Canadian opportunities for electricians, HVAC technicians, plumbers, welders, carpenters and construction professionals. Filter current listings by trade, location and work type.</p>
        </div>
      </header>

      <section aria-labelledby="canada-trades">
        <h2 id="canada-trades">Browse trade jobs in Canada</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={`/jobs?country=Canada&q=${encodeURIComponent(trade)}`}>{label}</Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="canada-provinces">
        <h2 id="canada-provinces">Explore jobs by province</h2>
        <div className="chips">
          {provinces.map((province) => (
            <Link className="chip" key={province} href={`/jobs?country=Canada&region=${encodeURIComponent(province)}`}>{province}</Link>
          ))}
        </div>
      </section>

      <section className="jobs-results" aria-labelledby="canada-latest-jobs">
        <div className="jobs-results-heading">
          <div>
            <span className="jobs-section-eyebrow">CANADA OPPORTUNITIES</span>
            <h2 id="canada-latest-jobs">Latest jobs in Canada</h2>
            <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
          </div>
          <Link className="btn btn-ghost" href="/jobs?country=Canada">View all Canada jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current Canada listings" body="New verified Canadian opportunities will appear here as they are published. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>

      <section className="prose">
        <h2>Find your next skilled-trades opportunity</h2>
        <p>ZibaHub helps job seekers discover skilled-trade roles and career pathways. Review each employer's requirements, location, pay details and application instructions before applying. Listings are shown only when they meet ZibaHub's active-job filters.</p>
      </section>
    </div>
  );
}
