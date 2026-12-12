import Link from "next/link";
import { salaryBands, publishedTrades } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trade Salaries by Job & Country", description: "Compare skilled-trade pay estimates by occupation, country, region and experience. Check each source, currency, unit and reference period.", path: "/salaries" });

export default async function SalariesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const query = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value || ""]));
  const result = await load(() => Promise.all([salaryBands(query), publishedTrades()]));
  const chartBands = result.ok ? result.data[0].slice(0, 5) : [];
  const maxMid = Math.max(1, ...chartBands.map((band) => band.midCents));
  return (
    <div className="shell page zh-directory-page zh-page-salaries">
      <h1 className="page-title">Salary context</h1>
      <p>Bands stored in the database are estimates, not official government wage claims. Pay period is not recorded for every band, so do not assume a figure is hourly or annual unless its source note confirms that. Use the calculators for arithmetic you control.</p>
      <form className="filters glass" action="/salaries">
        <label>Trade<select name="trade" defaultValue={query.trade || ""}><option value="">Any</option>{result.ok ? result.data[1].map((trade) => <option key={trade.id} value={trade.slug}>{trade.name}</option>) : null}</select></label>
        <label>Country<select name="country" defaultValue={query.country || ""}><option value="">Any</option><option>United States</option><option>United Kingdom</option><option>Canada</option></select></label>
        <label>Region<input name="region" defaultValue={query.region || ""} /></label>
        <label>Experience<select name="experience" defaultValue={query.experience || ""}><option value="">Any</option><option>Entry</option><option>Journeyman</option><option>Senior</option></select></label>
        <button className="btn" type="submit">Show bands</button>
      </form>
      {!result.ok ? <DatabaseNotice /> : result.data[0].length === 0 ? <EmptyState title="No bands for that filter" body="No matching published salary records are available yet. We do not fill the chart with invented numbers." href="/calculators" action="Open calculators" /> : (
        <>
          <section className="zh-salary-chart-panel" aria-labelledby="salary-chart-heading">
            <div className="zh-section-heading"><h2 id="salary-chart-heading">Published Skilled Trade Compensation</h2><p>Comparison based only on stored salary-record midpoints; units and pay period are shown only when the source provides them.</p></div>
            <div className="zh-salary-bars">
              {chartBands.map((band) => (
                <div className="zh-salary-bar-item" key={band.id}>
                  <strong>{money(band.midCents, band.currency)}</strong>
                  <div className="zh-salary-bar-track"><span style={{ height: `${Math.max(8, Math.round((band.midCents / maxMid) * 100))}%` }} /></div>
                  <b>{band.trade?.name || "Trade"}</b>
                  <small>{band.country}</small>
                </div>
              ))}
            </div>
          </section>
          <div className="table-wrap"><table><thead><tr><th>Trade</th><th>Place</th><th>Experience</th><th>Low</th><th>Mid</th><th>High</th><th>Source note</th></tr></thead><tbody>
            {result.data[0].map((band) => <tr key={band.id}><td>{band.trade ? <Link href={`/salaries/${band.trade.slug}`}>{band.trade.name}</Link> : "Trade"}</td><td>{[band.city, band.region, band.country].filter(Boolean).join(", ")}</td><td>{band.experience}</td><td>{money(band.lowCents, band.currency)}</td><td>{money(band.midCents, band.currency)}</td><td>{money(band.highCents, band.currency)}</td><td>{band.sourceNote}</td></tr>)}
          </tbody></table></div>
        </>
      )}
    </div>
  );
}
