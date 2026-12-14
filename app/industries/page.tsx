import Link from "next/link";
import { listJobs } from "@/services/jobs";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Hospitality, Grocery & Fitness Jobs",
  description: "Explore hospitality, grocery retail and fitness trainer opportunities alongside skilled-trade careers.",
  path: "/industries",
});

const sectors = [
  { slug: "hotels", number: "01", title: "Hotels & Hospitality", eyebrow: "HOSPITALITY", description: "Explore hotel operations, guest services, front desk, housekeeping, concierge and resort roles.", roles: ["Hotel manager", "Front desk receptionist", "Executive chef", "Concierge", "Housekeeping supervisor"], icon: "✦" },
  { slug: "grocery", number: "02", title: "Grocery & Retail", eyebrow: "RETAIL", description: "Discover store operations, supermarket departments, inventory, customer service and merchandising opportunities.", roles: ["Store manager", "Department supervisor", "Inventory specialist", "Customer service lead", "Merchandising coordinator"], icon: "▦" },
  { slug: "trainers", number: "03", title: "Fitness & Trainers", eyebrow: "FITNESS & WELLNESS", description: "Find career paths in fitness facilities, private gyms, wellness centres and personal training.", roles: ["Personal trainer", "Gym manager", "Group fitness instructor", "Nutrition coach", "Strength specialist"], icon: "↗" },
] as const;

export default async function IndustriesPage() {
  const result = await load(() => Promise.all(sectors.map((sector) => listJobs({ sector: sector.slug }))));
  const total = result.ok ? result.data.reduce((sum, item) => sum + item.total, 0) : 0;
  return (
    <div className="zh-industries-page">
      <header className="zh-industries-hero">
        <div>
          <p className="kicker">Home / Industries</p>
          <h1>Jobs Beyond<br/><em>the Trades</em></h1>
          <p>Explore opportunities in hospitality, grocery retail and fitness across the markets served by ZibaHub.</p>
          <form className="zh-industries-search" action="/jobs">
            <input name="q" placeholder="Job title or keyword" aria-label="Job title or keyword" />
            <input name="city" placeholder="Location or country" aria-label="Location or country" />
            <button className="btn btn-amber" type="submit">Search</button>
          </form>
          <div className="zh-industries-hero-meta"><span>{result.ok ? total.toLocaleString() : "—"} live matching listings</span><span>3 industry areas</span></div>
        </div>
      </header>
      <div className="shell page zh-industries-content">
        {!result.ok ? <DatabaseNotice /> : total === 0 ? <EmptyState title="No matching live listings yet" body="Industry opportunities will appear here when employers publish matching vacancies. We do not add placeholder roles." href="/jobs" action="Browse all jobs" /> : null}
        <section className="zh-industry-feature-list" aria-label="Industry job areas">
          {sectors.map((sector, index) => {
            const count = result.ok ? result.data[index].total : 0;
            return (
              <article className={`zh-industry-feature ${index % 2 ? "reverse" : ""}`} key={sector.slug}>
                <div className={`zh-industry-feature-art industry-art-${sector.slug}`} aria-hidden="true"><span>{sector.number}</span><strong>{sector.icon}</strong><small>{sector.eyebrow}</small></div>
                <div className="zh-industry-feature-copy">
                  <span className="zh-guide-label">{sector.number} / {sector.eyebrow}</span>
                  <h2>{sector.title}</h2>
                  <p>{sector.description}</p>
                  <h3>Popular roles</h3>
                  <div className="zh-industry-feature-roles">{sector.roles.map((role) => <span key={role}>{role}</span>)}</div>
                  <div className="zh-industry-feature-bottom"><strong>{count.toLocaleString()} <small>matching jobs</small></strong><Link className="btn btn-amber" href={`/jobs?sector=${sector.slug}`}>Browse Jobs <span aria-hidden="true">→</span></Link></div>
                </div>
              </article>
            );
          })}
        </section>
        <section className="zh-industry-stats">
          <div><strong>{result.ok ? total.toLocaleString() : "—"}</strong><span>Live matching roles</span></div>
          <div><strong>3</strong><span>Industry areas</span></div>
          <div><strong>Global</strong><span>Country filters available</span></div>
          <div><strong>1</strong><span>Shared job directory</span></div>
        </section>
      </div>
    </div>
  );
}
