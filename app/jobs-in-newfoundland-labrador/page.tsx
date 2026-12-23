import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { JobList } from "@/components/jobs/JobList";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Millwright & Skilled Trades Jobs in Newfoundland and Labrador",
  description: "Browse current skilled-trades, industrial maintenance, millwright, electrical and construction opportunities in Newfoundland and Labrador, Canada. Compare live employer, location, pay and application details.",
  path: "/jobs-in-newfoundland-labrador",
});

export default async function NewfoundlandAndLabradorJobsPage() {
  const result = await load(async () => {
    const [regionPageOne, regionPageTwo, cityRecordedPage] = await Promise.all([
      listJobs({ country: "Canada", region: "Newfoundland and Labrador", page: "1" }),
      listJobs({ country: "Canada", region: "Newfoundland and Labrador", page: "2" }),
      // Some source records provide "Newfoundland & Labrador" as their city
      // instead of the region. Include these without duplicating records.
      listJobs({ country: "Canada", city: "Newfoundland & Labrador", page: "1" }),
    ]);

    const uniqueJobs = new Map(
      [...regionPageOne.jobs, ...regionPageTwo.jobs, ...cityRecordedPage.jobs]
        .map((job) => [job.slug, job] as const),
    );
    const jobs = [...uniqueJobs.values()].sort(
      (a, b) => b.postedAt.getTime() - a.postedAt.getTime(),
    );

    return {
      jobs,
      total: regionPageOne.total + cityRecordedPage.total,
    };
  });

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Newfoundland and Labrador, Canada</p>
          <h1 className="page-title">Millwright &amp; Skilled Trades Jobs in Newfoundland and Labrador</h1>
          <p className="jobs-intro">
            Explore current skilled-trade openings across Newfoundland and Labrador, including industrial maintenance, millwright, electrical, mechanical and construction work where employers have active vacancies. Compare the listed work location, employer, pay period, requirements and application route before applying.
          </p>
          <p className="jobs-intro">
            Some source listings record the province in the city field while others use the region field. ZibaHub brings both formats together here and removes duplicate records. Availability changes as employers close or renew vacancies.
          </p>
        </div>
      </header>

      <section className="jobs-results" aria-labelledby="newfoundland-latest">
        <div className="jobs-results-heading">
          <div>
            <span className="jobs-section-eyebrow">CURRENT REGIONAL OPPORTUNITIES</span>
            <h2 id="newfoundland-latest">Latest skilled-trades jobs in Newfoundland and Labrador</h2>
            <p><strong>{result.ok ? result.data.total : 0}</strong> active regional listings currently available on ZibaHub</p>
          </div>
          <Link className="btn btn-ghost" href="/jobs-in-canada">Browse all Canada jobs</Link>
        </div>
        {!result.ok ? <DatabaseNotice /> : result.data.jobs.length ? <JobList jobs={result.data.jobs} /> : (
          <EmptyState
            title="No current regional listings"
            body="New employer-verified openings will appear here when they become available. Browse all Canadian roles or check back soon."
            href="/jobs-in-canada"
            action="Browse Canada jobs"
          />
        )}
      </section>

      <section className="prose">
        <h2>What to check before applying in Newfoundland and Labrador</h2>
        <p>Industrial maintenance and millwright vacancies can involve plant equipment, rotating machinery, preventive maintenance, shutdown work and fault diagnosis. Read each employer's own description to confirm the actual duties rather than relying on a job title alone.</p>
        <p>Electrical, mechanical, welding, plumbing and construction roles may have different certification, apprenticeship, safety and travel requirements. Confirm the required credentials with the employer and relevant provincial authority before accepting regulated work.</p>
        <p>Compare the stated pay currency and frequency, overtime, shift pattern, accommodation or travel arrangements, worksite location and application closing date. The original employer or source remains responsible for confirming that a vacancy is still open.</p>
        <p>Explore more opportunities in <Link href="/jobs-in-canada">Canada</Link>, browse <Link href="/jobs">all current jobs</Link> or visit the <Link href="/guides">skilled-trades career guides</Link>.</p>
      </section>
    </div>
  );
}
