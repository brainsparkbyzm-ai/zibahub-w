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
  title: "Skilled Trades Jobs in Canada",
  description: "Find skilled trades jobs in Canada. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities across Canadian provinces.",
  path: "/jobs-in-canada",
});
  try {
    const count = await countIndexableCountryJobs("Canada");
    return hasIndexableCountryJobSupply(count)
      ? metadata
      : { ...metadata, robots: { index: false, follow: true } };
  } catch {
    return { ...metadata, robots: { index: false, follow: true } };
  }
}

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
            <Link className="chip" key={trade} href={`/jobs?country=Canada&trade=${encodeURIComponent(trade)}`}>{label}</Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="canada-featured-city">
        <h2 id="canada-featured-city">Explore local skilled-trades opportunities</h2>
        <div className="chips">
          <Link className="chip" href="/jobs-in-north-bay-ontario">North Bay, Ontario jobs</Link>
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
          <EmptyState title="No current Canada listings" body="New Canadian listings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>

      <section className="prose">
        <h2>Find your next skilled-trades opportunity</h2>
        <p>ZibaHub helps job seekers discover skilled-trade roles and career pathways. Review each employer's requirements, location, pay details and application instructions before applying. Listings are shown only when they meet ZibaHub's active-job filters.</p>
      </section>
      <section className="prose" aria-labelledby="canada-job-search-guide">
        <h2 id="canada-job-search-guide">How to compare skilled-trade jobs in Canada</h2>
        <p>Trade opportunities are spread across provinces and territories, and the same occupation can have different local demand, work conditions and credential requirements. Compare the actual worksite, shift, travel, employment type and whether the role is residential, commercial, industrial or maintenance work. Use the province links above to narrow your search by location.</p>
        <h3>Understand certification and mobility</h3>
        <p>Some trades are regulated provincially or territorially. Requirements can include apprenticeship training, examinations, a certificate of qualification or other local credentials. The Red Seal endorsement is relevant to designated trades, but it does not replace checking the rules for the occupation and jurisdiction where the work will take place. Confirm credential recognition before relocating or accepting regulated duties.</p>
        <h3>Prepare a focused application</h3>
        <ul>
          <li>Describe your hands-on experience, tools, machinery, systems and project environments.</li>
          <li>List apprenticeship stages, trade certificates, safety training and any applicable Red Seal status accurately.</li>
          <li>Compare hourly or annual pay, overtime, benefits, travel, accommodation and shift arrangements.</li>
          <li>Verify the employer, worksite, vacancy status and application instructions before sharing sensitive documents.</li>
        </ul>
        <p>Use the <Link href="/trades">trade directory</Link> to explore occupations, review <Link href="/training">training options</Link>, find <Link href="/apprenticeships">apprenticeship pathways</Link> and compare the available <Link href="/salaries">salary information</Link>. Check current provincial or territorial rules and the employer's requirements before making a career or relocation decision.</p>
      </section>
    </div>
  );
}
