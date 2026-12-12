import Link from "next/link";
import { db } from "@/lib/db";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Hire Skilled Tradespeople | Employers",
  description: "Recruit skilled tradespeople, publish vacancies for review and explore employer profiles on ZibaHub.",
  path: "/employers",
});

const benefits = [
  ["Trade-focused discovery", "Publish vacancies in skilled-trade categories so candidates can find roles relevant to their experience."],
  ["Company presence", "Create a company profile with your website, location and hiring information."],
  ["Application management", "Review applications and manage job activity from your employer workspace."],
];

const steps = [
  ["01", "Create your account", "Register an employer account and provide your company details."],
  ["02", "Build your company profile", "Add your location, website and a clear description of your business."],
  ["03", "Submit a job for review", "Provide the trade, location, pay and application details for moderation."],
];

export default async function EmployersPage() {
  const result = await load(() => db.company.findMany({
    where: { status: "PUBLISHED" },
    include: { _count: { select: { jobs: true } } },
    orderBy: { name: "asc" },
    take: 12,
  }));

  return (
    <main className="zh-employer-page">
      <header className="zh-employer-hero">
        <div className="zh-employer-hero-inner">
          <p className="kicker">Home / For Employers</p>
          <h1>Hire Skilled<br/><em>Talent Faster.</em></h1>
          <p>Connect with tradespeople across the US, UK, Canada and Europe. Publish genuine vacancies and manage your hiring activity on ZibaHub.</p>
          <div className="zh-employer-actions">
            <Link className="btn btn-amber" href="/employer/jobs/new">Post a Job</Link>
            <Link className="zh-outline-light" href="/contact">Contact ZibaHub</Link>
          </div>
          <div className="zh-employer-proof"><span>Trade-specific categories</span><span>Company profiles</span><span>Review before publication</span></div>
        </div>
      </header>

      <section className="zh-employer-section">
        <div className="zh-section-heading"><h2>Why Employers Choose ZibaHub</h2><p>Tools for hiring teams recruiting in skilled trades.</p></div>
        <div className="zh-employer-benefits">
          {benefits.map(([title, description], index) => <article key={title}><span>{["01","02","03"][index]}</span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>

      <section className="zh-employer-how">
        <div className="zh-section-heading"><h2>How It Works</h2><p>A straightforward route from company registration to a reviewed job listing.</p></div>
        <div className="zh-employer-steps">
          {steps.map(([number, title, description]) => <article key={number}><strong>{number}</strong><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>

      <section className="zh-employer-pricing">
        <div><span className="zh-guide-label">Employer solutions</span><h2>Choose the right way to reach trade talent.</h2><p>Review the current posting and visibility options, including Free, Featured and Premium listings.</p></div>
        <Link className="btn btn-amber" href="/pricing">View current pricing</Link>
      </section>

      <section className="zh-employer-faq">
        <div className="zh-section-heading"><h2>Frequently Asked Questions</h2><p>How employer accounts and job submissions work on ZibaHub.</p></div>
        <div>
          <details><summary>How do I start posting a job?</summary><p>Create an employer account, complete your company profile and submit the vacancy through the five-step job form.</p></details>
          <details><summary>Are jobs published immediately?</summary><p>No. New job submissions enter the platform review process before they appear publicly.</p></details>
          <details><summary>Can I update a job after submission?</summary><p>Use your employer workspace to open the job record and review the available editing actions for its current status.</p></details>
          <details><summary>Which markets can I recruit in?</summary><p>ZibaHub supports job discovery across the United States, Canada, United Kingdom and selected European markets. Check the country options in the job form.</p></details>
        </div>
      </section>

      <section className="zh-employer-final">
        <h2>Ready to build your crew?</h2>
        <p>Set up your company profile and submit your first skilled-trade vacancy.</p>
        <div><Link className="btn btn-amber" href="/employer/jobs/new">Post a Job Now</Link><Link className="zh-outline-light" href="#employer-directory">Explore Employers</Link></div>
      </section>

      <section id="employer-directory" className="zh-employer-directory">
        <div className="zh-section-heading"><h2>Employers on ZibaHub</h2><p>Published company profiles and the roles connected to each business.</p></div>
        {!result.ok ? <DatabaseNotice /> : result.data.length ? (
          <div className="zh-employer-directory-grid">
            {result.data.map((company) => (
              <article className="zh-employer-directory-card" key={company.id}>
                <span className="zh-employer-directory-mark" aria-hidden="true">{company.name.slice(0,1).toUpperCase()}</span>
                <div><h3><Link href={`/employers/${company.slug}`}>{company.name}</Link></h3><p>{[company.city, company.country].filter(Boolean).join(", ") || "Location not listed"}</p><small>{company._count.jobs} published job records {company.isSeed ? <SampleBadge /> : null}</small></div>
              </article>
            ))}
          </div>
        ) : <EmptyState title="No published employers yet" body="Company profiles appear here after an admin publishes them." href="/sign-up" action="Create an employer account" />}
        <p className="zh-employer-directory-link"><Link href="/employers">Browse published employer profiles</Link></p>
      </section>
    </main>
  );
}
