import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Hire Skilled Tradespeople | Employer Recruitment",
  description: "Create an employer profile and submit electrician, HVAC, plumbing, welding and construction vacancies for review on ZibaHub.",
  path: "/for-employers",
});

const benefits = [
  ["Trade-focused discovery", "Publish roles in skilled-trade categories so candidates can find opportunities relevant to their work."],
  ["Company presence", "Create a company profile with your website, location and hiring information."],
  ["Application management", "Review applications and manage job activity through your employer workspace."],
];

const steps = [
  ["01", "Create your account", "Register an employer account and provide your company details."],
  ["02", "Build your company profile", "Add your location, website and a clear description of your business."],
  ["03", "Publish a job for review", "Submit the trade, location, pay and application details for moderation."],
];

export default function ForEmployersPage() {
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
          <div className="zh-employer-proof"><span>Trade-specific categories</span><span>Company profiles</span><span>Job review workflow</span></div>
        </div>
      </header>

      <section className="zh-employer-section">
        <div className="zh-section-heading"><h2>Why Employers Choose ZibaHub</h2><p>Tools for hiring teams recruiting in skilled trades.</p></div>
        <div className="zh-employer-benefits">
          {benefits.map(([title, description], index) => <article key={title}><span>{["01","02","03"][index]}</span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>

      <section className="zh-employer-how">
        <div className="zh-section-heading"><h2>How It Works</h2><p>A straightforward path from company registration to a reviewed job listing.</p></div>
        <div className="zh-employer-steps">
          {steps.map(([number, title, description]) => <article key={number}><strong>{number}</strong><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>

      <section className="zh-employer-pricing">
        <div><span className="zh-guide-label">Employer solutions</span><h2>Choose the right way to reach trade talent.</h2><p>Review the currently configured posting and visibility options before you publish a vacancy.</p></div>
        <Link className="btn btn-amber" href="/pricing">View employer pricing</Link>
      </section>

      <section className="zh-employer-final">
        <h2>Ready to build your crew?</h2>
        <p>Set up your company profile and submit your first skilled-trade vacancy.</p>
        <div><Link className="btn btn-amber" href="/employer/jobs/new">Post a Job Now</Link><Link className="zh-outline-light" href="/employers">Explore Employers</Link></div>
      </section>
    </main>
  );
}
