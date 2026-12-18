import Link from "next/link";
import { globalSearch } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = { ...pageMeta({ title: "Search", description: "Search jobs, trades, training, guides, and employers.", path: "/search" }), robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const q = (Array.isArray(raw.q) ? raw.q[0] : raw.q) || "";
  const result = q.length >= 2 ? await load(() => globalSearch(q)) : null;
  return (
    <div className="shell page zh-directory-page zh-page-search">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Global directory search</p>
          <h1 className="page-title">Search</h1>
          <p className="jobs-intro">Search across live jobs, trades, apprenticeships, training courses, career guides, and employers.</p>
        </div>
      </header>
      <form className="filters glass" action="/search">
        <label>Query<input name="q" defaultValue={q} minLength={2} placeholder="Electrician, welding, HVAC..." required /></label>
        <button className="btn" type="submit">Search</button>
      </form>
      {q.length < 2 ? <EmptyState title="Type at least two characters" body="Search covers jobs, trades, apprenticeships, training, guides, and employers." /> : !result || !result.ok ? <DatabaseNotice /> : (
        <div className="grid-2">
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2>Jobs</h2>
              <span className="badge">{result.data.jobs.length}</span>
            </div>
            {result.data.jobs.length ? result.data.jobs.map((job) => <p key={job.id}><Link href={`/jobs/${job.slug}`}>{job.title}</Link></p>) : <p className="muted">No matching jobs.</p>}
          </section>
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2>Trades</h2>
              <span className="badge">{result.data.trades.length}</span>
            </div>
            {result.data.trades.length ? result.data.trades.map((item) => <p key={item.id}><Link href={`/trades/${item.slug}`}>{item.name}</Link></p>) : <p className="muted">No matching trades.</p>}
          </section>
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2>Apprenticeships</h2>
              <span className="badge">{result.data.apprenticeships.length}</span>
            </div>
            {result.data.apprenticeships.length ? result.data.apprenticeships.map((item) => <p key={item.id}><Link href={`/apprenticeships/${item.slug}`}>{item.title}</Link></p>) : <p className="muted">No matching apprenticeships.</p>}
          </section>
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2>Training</h2>
              <span className="badge">{result.data.courses.length}</span>
            </div>
            {result.data.courses.length ? result.data.courses.map((item) => <p key={item.id}><Link href={`/training/${item.slug}`}>{item.title}</Link></p>) : <p className="muted">No matching training courses.</p>}
          </section>
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2>Guides</h2>
              <span className="badge">{result.data.guides.length}</span>
            </div>
            {result.data.guides.length ? result.data.guides.map((item) => <p key={item.id}><Link href={`/guides/${item.slug}`}>{item.title}</Link></p>) : <p className="muted">No matching guides.</p>}
          </section>
          <section className="card">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <h2>Employers</h2>
              <span className="badge">{result.data.employers.length}</span>
            </div>
            {result.data.employers.length ? result.data.employers.map((item) => <p key={item.id}><Link href={`/employers/${item.slug}`}>{item.name}</Link></p>) : <p className="muted">No matching employers.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
