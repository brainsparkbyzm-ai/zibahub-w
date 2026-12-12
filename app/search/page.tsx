import Link from "next/link";
import { globalSearch } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { salaryRange } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = { ...pageMeta({ title: "Search Jobs, Trades, Training & Guides", description: "Search skilled-trade job listings, trades, apprenticeships, courses and career guides on ZibaHub.", path: "/search" }), robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const q = (Array.isArray(raw.q) ? raw.q[0] : raw.q) || "";
  const country = (Array.isArray(raw.country) ? raw.country[0] : raw.country) || "";
  const result = q.trim().length >= 2 ? await load(() => globalSearch(q, country)) : null;
  const data = result?.ok ? result.data : null;
  const tabs = [
    ["jobs", "Jobs", data?.jobs.length || 0],
    ["trades", "Trades", data?.trades.length || 0],
    ["training", "Training", (data?.apprenticeships.length || 0) + (data?.courses.length || 0)],
    ["guides", "Guides", data?.guides.length || 0],
  ] as const;
  return (
    <div className="shell page zh-search-page">
      <header className="zh-search-header">
        <p className="kicker">Home / Search</p>
        <h1 className="page-title">{q ? `Search results for “${q}”` : "Search ZibaHub"}</h1>
        <p>Find skilled-trade jobs, career pathways, training and practical guidance.</p>
        <form className="zh-search-main-form" action="/search">
          <label><span>Job title, trade or keyword</span><input name="q" minLength={2} required defaultValue={q} placeholder="e.g. Electrician" /></label>
          <label><span>Country or market</span><select name="country" defaultValue={country}><option value="">Any country</option><option>United States</option><option>Canada</option><option>United Kingdom</option><option>Germany</option><option>France</option><option>Netherlands</option><option>Ireland</option><option>Spain</option><option>Italy</option></select></label>
          <button className="btn btn-amber" type="submit">Search</button>
        </form>
      </header>
      {q.trim().length < 2 ? <EmptyState title="Start your search" body="Enter at least two characters to search published jobs, trades, apprenticeships, courses, guides and employers." href="/jobs" action="Browse all jobs" /> : !result || !result.ok ? <DatabaseNotice /> : (
        <>
          <nav className="zh-search-result-tabs" aria-label="Search result categories">
            {tabs.map(([id, label, count]) => <a key={id} href={`#${id}`}>{label} <b>{count}</b></a>)}
          </nav>
          <div className="zh-search-result-summary">Showing up to six matching items in each category for <strong>{q}</strong>{country ? <> in <strong>{country}</strong></> : null}.</div>

          <section className="zh-search-results-section" id="jobs">
            <div className="zh-section-heading"><h2>Jobs <span>({data.jobs.length} shown)</span></h2><p>Published opportunities matching your search.</p></div>
            {data.jobs.length ? <div className="zh-search-result-list">{data.jobs.map((job) => (
              <article key={job.id} className="zh-search-result-row">
                <div><h3><Link href={`/jobs/${job.slug}`}>{job.title}</Link></h3><p>{job.company?.name || "Employer"} · {[job.city, job.country].filter(Boolean).join(", ")}</p><small>{job.employmentType.replaceAll("_", " ").toLowerCase()}</small></div>
                <strong>{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong>
                <Link className="btn btn-amber" href={`/jobs/${job.slug}`}>View Job</Link>
              </article>
            ))}</div> : <p className="zh-search-empty">No published job matches were found.</p>}
          </section>

          <section className="zh-search-results-section" id="trades">
            <div className="zh-section-heading"><h2>Trades <span>({data.trades.length} shown)</span></h2></div>
            {data.trades.length ? <div className="zh-search-mini-grid">{data.trades.map((trade) => <Link className="zh-search-mini-card" key={trade.id} href={`/trades/${trade.slug}`}><strong>{trade.name}</strong><span>{trade.summary}</span><b>Explore trade →</b></Link>)}</div> : <p className="zh-search-empty">No matching trades were found.</p>}
          </section>

          <section className="zh-search-results-section" id="training">
            <div className="zh-section-heading"><h2>Training <span>({data.apprenticeships.length + data.courses.length} shown)</span></h2></div>
            {data.apprenticeships.length || data.courses.length ? <div className="zh-search-mini-grid">
              {data.apprenticeships.map((item) => <Link className="zh-search-mini-card" key={item.id} href={`/apprenticeships/${item.slug}`}><strong>{item.title}</strong><span>{item.providerName} · {item.country} · {item.paid ? "Paid" : "Unpaid"}</span><b>View programme →</b></Link>)}
              {data.courses.map((item) => <Link className="zh-search-mini-card" key={item.id} href={`/training/${item.slug}`}><strong>{item.title}</strong><span>{item.provider?.name || "Training provider"} · {item.country || "Location varies"}</span><b>View course →</b></Link>)}
            </div> : <p className="zh-search-empty">No matching training programmes were found.</p>}
          </section>

          <section className="zh-search-results-section" id="guides">
            <div className="zh-section-heading"><h2>Guides <span>({data.guides.length} shown)</span></h2></div>
            {data.guides.length ? <div className="zh-search-mini-grid">{data.guides.map((guide) => <Link className="zh-search-mini-card" key={guide.id} href={`/guides/${guide.slug}`}><strong>{guide.title}</strong><span>{guide.excerpt}</span><b>Read guide →</b></Link>)}</div> : <p className="zh-search-empty">No matching career guides were found.</p>}
          </section>
        </>
      )}
    </div>
  );
}
