import Link from "next/link";
import { notFound } from "next/navigation";
import { tradeBySlug } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice } from "@/components/ui/States";
import { JobList } from "@/components/jobs/JobList";
import { renderMarkdown } from "@/lib/markdown";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await load(() => tradeBySlug(slug));
  if (!result.ok || !result.data) return pageMeta({ title: "Trade Guide | ZibaHub", description: "Explore skilled trades, career opportunities, salaries and apprenticeships on ZibaHub.", path: `/trades/${slug}` });
  const trade = result.data;
  const description = trade.description.replace(/[#*_\x60>\[\]()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  return pageMeta({ title: `${trade.name} Careers, Jobs & Salary Guide | ZibaHub`, description: description || `Explore ${trade.name} jobs, salaries and apprenticeships on ZibaHub.`, path: `/trades/${slug}` });
}

export default async function TradePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await load(() => tradeBySlug(slug));
  if (!result.ok) return <div className="shell page"><DatabaseNotice /></div>;
  if (!result.data) notFound();
  const trade = result.data;
  return (
    <div className="zh-trade-detail-page">
      <header className="zh-trade-detail-hero">
        <div className="zh-trade-detail-inner">
          <p className="kicker">Home / Trades / {trade.name}</p>
          <h1 className="page-title">{trade.name}</h1>
          <p>{trade.summary}</p>
          <div className="zh-trade-detail-stats">
            <span><small>Active openings</small><strong>{trade.jobs.length}</strong></span>
            <span><small>Salary records</small><strong>{trade.salaryBands.length}</strong></span>
          </div>
          <div className="zh-trade-detail-actions">
            <Link className="btn btn-amber" href={`/jobs?trade=${trade.slug}`}>Browse {trade.name} jobs</Link>
            <Link className="zh-outline-light" href={`/apprenticeships?trade=${trade.slug}`}>Training routes</Link>
          </div>
        </div>
      </header>

      <div className="shell page zh-trade-detail-content">
        <section className="zh-trade-about">
          <div><span className="zh-guide-label">Trade overview</span><h2>What a {trade.name} Does</h2><div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(trade.description) }} /></div>
          <aside><h3>Explore this career</h3><Link href={`/jobs?trade=${trade.slug}`}>Current job listings →</Link><Link href={`/apprenticeships?trade=${trade.slug}`}>Apprenticeship programmes →</Link><Link href={`/salaries?trade=${trade.slug}`}>Salary context →</Link></aside>
        </section>

        {trade.salaryBands.length ? (
          <section className="zh-trade-salary-section">
            <div className="zh-section-heading"><h2>Salary by Country &amp; Experience</h2><p>Published salary records for this trade. Figures remain in their recorded currency and pay basis.</p></div>
            <div className="zh-trade-salary-grid">
              {trade.salaryBands.map((band) => (
                <article className="zh-trade-salary-card" key={band.id}>
                  <span>{band.country}{band.region ? ` · ${band.region}` : ""}</span>
                  <strong>{band.experience}</strong>
                  <p>{money(band.lowCents, band.currency)} – {money(band.highCents, band.currency)}</p>
                  <small>{band.sourceNote}</small>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="zh-trade-open-jobs">
          <div className="zh-section-heading"><h2>Open {trade.name} Jobs</h2><p>Explore published, currently active opportunities associated with this trade.</p></div>
          {trade.jobs.length ? <JobList jobs={trade.jobs} /> : <p className="zh-trade-empty">There are no active listings for this trade at the moment.</p>}
        </section>
      </div>
    </div>
  );
}
