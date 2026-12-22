import Link from "next/link";
import { publishedTrades } from "@/services/content";
import { db } from "@/lib/db";
import { hasPublishedDirectoryContent } from "@/lib/site-indexability";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata() {
  const metadata = pageMeta({ title: "Skilled Trades & Career Paths", description: "Explore electrician, HVAC, plumbing, welding and construction careers. Compare trade roles, live jobs, apprenticeship routes and pay context.", path: "/trades" });
  const count = await db.trade.count({ where: { status: "PUBLISHED", isSeed: false } }).catch(() => 0);
  return hasPublishedDirectoryContent(count) ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default async function TradesPage() {
  const result = await load(publishedTrades);
  return (
    <div className="shell page zh-directory-page zh-page-trades">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Trade directory</p>
          <h1 className="page-title">Trades</h1>
          <p className="jobs-intro">Explore skilled-trade career paths, from electrical and HVAC work to plumbing, welding, carpentry and construction. Each trade profile explains the work and links to related opportunities where listings are available.</p>
          <p className="jobs-intro">Use a profile to move between current jobs, apprenticeship listings and salary context. Requirements, licences and recognised qualifications differ by country and sometimes by state or province, so check the relevant local authority before paying for training or accepting work.</p>
        </div>
      </header>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No trades yet" body="An admin can add trades. The list is not filled with fake categories." /> : (
        <div className="grid-3">{result.data.map((trade) => <article key={trade.id} className="card"><h2><Link href={`/trades/${trade.slug}`}>{trade.name}</Link></h2><p>{trade.summary}</p></article>)}</div>
      )}
    </div>
  );
}
