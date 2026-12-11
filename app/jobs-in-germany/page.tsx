import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trades Jobs in Germany", description: "Find skilled trades jobs in Germany. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities.", path: "/jobs-in-germany" });

const trades = [
  ["Electrician jobs", "electrician"],
  ["HVAC jobs", "hvac"],
  ["Plumber jobs", "plumber"],
  ["Welder jobs", "welder"],
  ["Carpenter jobs", "carpenter"],
  ["Construction jobs", "construction"],
];

export default async function CountryJobsPage() {
  const result = await load(() => listJobs({ country: "Germany", page: "1" }));
  const jobs = result.ok ? result.data.jobs : [];
  const total = result.ok ? result.data.total : 0;
  return (
    <div className="shell page">
      <header className="jobs-hero"><div className="jobs-hero-copy">
        <p className="kicker jobs-kicker">ZibaHub · Germany careers</p>
        <h1 className="page-title">Skilled Trades Jobs in Germany</h1>
        <p className="jobs-intro">Find skilled trades jobs in Germany. Explore electrician, HVAC, plumbing, welding, carpentry and construction opportunities. Check language, qualification recognition and work-permit requirements with employers.</p>
      </div></header>
      <section aria-labelledby="country-trades">
        <h2 id="country-trades">Browse Germany jobs by trade</h2>
        <div className="chips">
          {trades.map(([label, trade]) => (
            <Link className="chip" key={trade} href={"/jobs?country=" + encodeURIComponent("Germany") + "&trade=" + encodeURIComponent(trade)}>{label}</Link>
          ))}
        </div>
      </section>
      <section className="jobs-results" aria-labelledby="country-latest-jobs">
        <div className="jobs-results-heading"><div>
          <span className="jobs-section-eyebrow">GERMANY OPPORTUNITIES</span>
          <h2 id="country-latest-jobs">Latest jobs in Germany</h2>
          <p><strong>{total}</strong> active listings currently available on ZibaHub</p>
        </div>
        <Link className="btn btn-ghost" href={"/jobs?country=" + encodeURIComponent("Germany")}>View all Germany jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : jobs.length ? <JobList jobs={jobs} /> : (
          <EmptyState title="No current listings" body="New Germany listings will appear here as they become available. Browse all jobs or check back soon." href="/jobs" action="Browse all jobs" />
        )}
      </section>
      <section className="prose">
        <h2>Explore Germany skilled-trades careers</h2>
        <p>Compare the employer, work location, pay currency, qualifications, employment type and application instructions on each listing. Requirements vary by role and location. Confirm right-to-work, licensing and certification requirements directly with the employer or relevant local authority before applying.</p>
      </section>
      <section className="prose" aria-labelledby="germany-qualification-recognition">
        <h2 id="germany-qualification-recognition">Understand qualification recognition in Germany</h2>
        <p>Recognition is not identical for every occupation or applicant. The appropriate process can depend on the profession, whether the qualification is academic or vocational, the applicant's nationality and the visa or residence route. The competent recognition authority can also depend on the occupation and the German federal state where the work is planned. Do not assume every trade requires the same formal recognition process.</p>
        <h3>Prepare before contacting an employer</h3>
        <ul>
          <li>Identify the German reference occupation that most closely matches your training and hands-on experience.</li>
          <li>Keep qualification certificates, course records, evidence of professional experience and an up-to-date CV together; ask the competent authority which documents need certified copies or translations.</li>
          <li>Check the job advert for German-language expectations, technical terminology, safety training, shift patterns and the exact worksite duties.</li>
          <li>Confirm whether the role, your qualification and your immigration route require a recognition or comparability procedure before relying on an offer.</li>
        </ul>
        <p>Use the official <a href="https://www.make-it-in-germany.com/en/visa-recognition/recognition" target="_blank" rel="noopener noreferrer">Make it in Germany qualification-recognition guide</a> to identify the process and relevant authority. Requirements are case-specific, so verify the result with the responsible recognition body and employer.</p>
      </section>
    </div>
  );
}
