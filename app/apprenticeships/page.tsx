import Link from "next/link";
import { listApprenticeships } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Skilled Trades Apprenticeships",
  description: "Compare published skilled-trade apprenticeships by country, trade, provider, duration and paid status.",
  path: "/apprenticeships",
});

export default async function ApprenticeshipsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const query = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value || ""]));
  const result = await load(() => listApprenticeships(query));
  const steps = [
    ["01", "Apply & match", "Find a published programme that fits your trade and location."],
    ["02", "Paid on-the-job training", "Check the provider's wage terms, hours and supervision."],
    ["03", "Classroom & practical study", "Build trade knowledge through the programme's stated training route."],
    ["04", "Earn your qualification", "Confirm the final credential and local recognition with the provider."],
  ];

  return (
    <div className="shell page zh-directory-page zh-page-apprenticeships">
      <header className="zh-program-hero">
        <p className="kicker">Home / Apprenticeships &amp; Training</p>
        <h1 className="page-title">Earn While <em>You Learn</em></h1>
        <p>Start your skilled-trade career with apprenticeship opportunities, hands-on training and recognised routes into work.</p>
        <nav className="zh-program-tabs" aria-label="Training categories">
          <Link className="active" href="/apprenticeships">Apprenticeships</Link>
          <Link href="/training">Certifications</Link>
          <Link href="/training">Trade Courses</Link>
        </nav>
      </header>

      <section className="zh-program-filter" aria-label="Filter apprenticeship programmes">
        <form className="filters glass" action="/apprenticeships">
          <label>Trade<input name="trade" placeholder="Trade slug" defaultValue={query.trade || ""} /></label>
          <label>Country<select name="country" defaultValue={query.country || ""}><option value="">Any country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Germany</option><option>France</option><option>Australia</option></select></label>
          <label>City<input name="city" placeholder="Any city" defaultValue={query.city || ""} /></label>
          <label>Provider<input name="provider" placeholder="Training provider" defaultValue={query.provider || ""} /></label>
          <label>Duration<input name="duration" placeholder="e.g. 4 years" defaultValue={query.duration || ""} /></label>
          <label>Paid<select name="paid" defaultValue={query.paid || ""}><option value="">Paid or unpaid</option><option value="1">Paid</option><option value="0">Unpaid</option></select></label>
          <label>Entry requirements<input name="requirements" placeholder="Keyword or qualification" defaultValue={query.requirements || ""} /></label>
          <button className="btn btn-amber" type="submit">Search programmes</button>
        </form>
        <div className="zh-program-count">{result.ok ? `Showing ${result.data.length} published programmes` : "Programme directory"}</div>
      </section>

      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? (
        <EmptyState title="No matching programmes" body="Try another country, trade or duration. Only published programmes are shown." />
      ) : (
        <section className="zh-program-grid" aria-label="Published apprenticeship programmes">
          {result.data.map((item, index) => (
            <article className="zh-program-card" key={item.id}>
              <div className={`zh-program-art zh-program-art-${index % 4}`} aria-hidden="true"><span>{["⚡", "❄", "🔧", "🛠"][index % 4]}</span></div>
              <div className="zh-program-card-body">
                <h2><Link href={`/apprenticeships/${item.slug}`}>{item.title}</Link></h2>
                <p className="zh-program-provider">{item.providerName}{item.company?.name ? ` · ${item.company.name}` : ""}</p>
                <div className="zh-program-meta">
                  <span>{item.duration || "Duration varies"}</span>
                  <span>{item.paid ? "Paid programme" : "Unpaid programme"}</span>
                </div>
                <p className="zh-program-place">{[item.city, item.region, item.country].filter(Boolean).join(" · ")}</p>
                {item.wageNote ? <p className="zh-program-wage">{item.wageNote}</p> : null}
                <Link className="btn btn-amber" href={`/apprenticeships/${item.slug}`}>Learn more</Link>
              </div>
            </article>
          ))}
        </section>
      )}

      <section className="zh-apprenticeship-steps">
        <div className="zh-section-heading"><h2>How Apprenticeships Work</h2><p>A four-step route from finding a programme to completing your training.</p></div>
        <div className="zh-step-grid">
          {steps.map(([number, title, description]) => <article className="zh-step-card" key={number}><strong>{number}</strong><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>

      <section className="zh-career-quiz-cta">
        <div><h2>Not sure which trade is right for you?</h2><p>Explore the trade directory and compare the work, skills and training routes.</p></div>
        <Link className="btn btn-amber" href="/trades">Explore trades</Link>
      </section>
    </div>
  );
}
