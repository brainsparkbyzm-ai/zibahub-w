import Link from "next/link";
import { publishedTrades } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trades & Career Paths", description: "Explore skilled trade career paths, required skills and related jobs, apprenticeships and salary information.", path: "/trades" });

const icons: Record<string, string> = {"electrician":"⚡","hvac-technician":"❄","plumber":"🔧","welder":"🛠","carpenter":"🪚","construction-worker":"🏗","heavy-equipment-operator":"🚜","industrial-maintenance":"⚙","roofer":"🏠","mechanic":"🔩","painter-decorator":"🖌","mason":"🧱"};

export default async function TradesPage() {
  const result = await load(publishedTrades);
  return (
    <div className="shell page zh-directory-page zh-page-trades">
      <header className="zh-trades-hero">
        <p className="kicker">Home / Trades Directory</p>
        <h1 className="page-title">Explore Skilled Trades</h1>
        <p>Discover career pathways, required skills and current opportunities across the trade directory.</p>
        <div className="zh-trades-hero-links">
          <Link href="/jobs">Browse jobs</Link><Link href="/apprenticeships">Apprenticeships</Link><Link href="/salaries">Salary context</Link>
        </div>
      </header>
      <section className="zh-trades-directory">
        <div className="zh-section-heading"><h2>Browse Skilled Trades</h2><p>Choose a trade to explore its work, training routes and available jobs.</p></div>
        {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No published trades yet" body="Trade profiles appear here when they are published." /> : (
          <div className="zh-trade-directory-grid">
            {result.data.map((trade) => (
              <article className="zh-trade-directory-card" key={trade.id}>
                <div className="zh-trade-directory-art" aria-hidden="true">{icons[trade.slug] || "🔧"}</div>
                <h3><Link href={`/trades/${trade.slug}`}>{trade.name}</Link></h3>
                <p>{trade.summary}</p>
                <Link className="zh-text-link" href={`/trades/${trade.slug}`}>Explore trade <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="zh-trades-quiz">
        <div><span className="zh-guide-label">Career planning</span><h2>Not sure where to start?</h2><p>Compare trade profiles, then review job and apprenticeship options in your chosen market.</p></div>
        <Link className="btn btn-amber" href="/jobs">Explore opportunities</Link>
      </section>
    </div>
  );
}
