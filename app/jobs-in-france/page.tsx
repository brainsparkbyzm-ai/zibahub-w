import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trades Jobs in France", description: "Find skilled trades jobs in France. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities.", path: "/jobs-in-france" });

const trades = [
  ["Electrician jobs", "electrician"],
  ["HVAC jobs", "hvac"],
  ["Plumber jobs", "plumber"],
  ["Welder jobs", "welder"],
  ["Carpenter jobs", "carpenter"],
  ["Construction jobs", "construction"],
];

export default async function CountryJobsPage() {
  const result = await load(() => listJobs({ country: "France", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;
  return (
    <div className="shell page">
      <header className="jobs-hero"><div className="jobs-hero-copy">
        <p className="kicker jobs-kicker">ZibaHub · France careers</p>
        <h1 className="page-title">Skilled Trades Jobs in France</h1>
        <p className="jobs-intro">Find skilled trades jobs in France. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities. Check language, qualification recognition and work-permit requirements with employers.</p>
      </div></header>
      <section aria-labelledby="country-trades">
        <h2 id="country-trades">Browse France jobs by trade</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("France") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
        </div>
      </section>
      <section className="jobs-results" aria-labelledby="country-latest-jobs">
        <div className="jobs-results-heading"><div>
          <span className="jobs-section-eyebrow">FRANCE OPPORTUNITIES</span>
          <h2 id="country-latest-jobs">Latest jobs in France</h2>
          <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
        </div>
        <Link className="btn btn-ghost" href={"/jobs?country=" + encodeURIComponent("France")}>View all France jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current listings" body="New France listings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>
      <section className="prose">
        <h2>Explore France skilled-trades careers</h2>
        <p>Compare the employer, work location, pay currency, qualifications, employment type and application instructions on each listing. Requirements vary by role and location. Confirm right-to-work, licensing and certification requirements directly with the employer or relevant local authority before applying.</p>
      </section>
      <section className="prose" aria-labelledby="france-qualifications">
        <h2 id="france-qualifications">Check trade qualifications before applying in France</h2>
        <p>Qualification requirements depend on the occupation. For a non-regulated profession, the prospective employer assesses the qualifications and professional level presented and may ask for a statement comparing a foreign diploma with the French education system. Regulated professions follow separate recognition rules, which can differ by profession and by where the qualification was awarded.</p>
        <h3>Prepare a clear application</h3>
        <ul>
          <li>Describe the trade tasks you have carried out, the tools and systems you know, and the type of sites where you have worked.</li>
          <li>Keep qualification certificates, apprenticeship records and evidence of relevant experience ready; arrange translations only where the employer or competent authority requires them.</li>
          <li>Ask the employer which qualifications, safety training, language level and work-eligibility documents are required for the actual duties.</li>
          <li>Compare the work location, hours, contract type, pay period and any travel or accommodation expectations before accepting an offer.</li>
        </ul>
        <p>For the official rules on foreign diplomas and professional recognition, consult <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F463" target="_blank" rel="noopener noreferrer">France's Service-Public guidance on recognising a foreign diploma</a>. Always check the route that applies to your profession rather than assuming that one document is accepted for every trade.</p>
      </section>
    </div>
  );
}
