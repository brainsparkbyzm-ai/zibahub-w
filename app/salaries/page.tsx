import Link from "next/link";
import { salaryBands, publishedTrades } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Skilled Trade Salaries by Job & Country",
  description: "Compare published skilled-trade salary records by occupation, country, region and experience. Check each source, currency and reference period.",
  path: "/salaries",
});

const markets = ["United States", "United Kingdom", "Canada", "Germany", "France", "Netherlands", "Ireland", "Australia"];

export default async function SalariesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value || ""]),
  );
  const result = await load(() => Promise.all([salaryBands(query), publishedTrades()]));
  const bands = result.ok ? result.data[0] : [];
  const recordCharts = bands.slice(0, 6);

  return (
    <div className="shell page zh-directory-page zh-page-salaries">
      <header className="zh-salary-hero">
        <p className="kicker">Home / Salary Intelligence</p>
        <h1 className="page-title">Salary Intelligence <em>you can check</em></h1>
        <p>Compare published pay records by trade, country and experience. Every figure stays tied to its recorded currency and source note.</p>
      </header>

      <section className="zh-salary-intro-panel">
        <div>
          <span className="zh-guide-label">PUBLISHED RECORDS</span>
          <h2>Skilled Trade Compensation</h2>
          <p>Review low, midpoint and high values from each stored record. Pay period is not recorded for every band, so no figure is labelled hourly or annual unless its source confirms that.</p>
        </div>
        <div className="zh-salary-intro-links">
          <Link href="/calculators">Take-home pay calculator →</Link>
          <Link href="/trades">Explore trade careers →</Link>
        </div>
      </section>

      <form className="filters glass zh-salary-filters" action="/salaries">
        <label>Trade
          <select name="trade" defaultValue={query.trade || ""}>
            <option value="">Any trade</option>
            {result.ok ? result.data[1].map((trade) => <option key={trade.id} value={trade.slug}>{trade.name}</option>) : null}
          </select>
        </label>
        <label>Country
          <select name="country" defaultValue={query.country || ""}>
            <option value="">Any market</option>
            {markets.map((market) => <option key={market}>{market}</option>)}
          </select>
        </label>
        <label>Region or city<input name="region" placeholder="e.g. Ontario" defaultValue={query.region || ""} /></label>
        <label>Experience
          <select name="experience" defaultValue={query.experience || ""}>
            <option value="">Any level</option><option>Entry</option><option>Apprentice</option><option>Journeyman</option><option>Senior</option><option>Master / Foreman</option>
          </select>
        </label>
        <button className="btn btn-amber" type="submit">Show salary records <span aria-hidden="true">→</span></button>
      </form>

      {!result.ok ? <DatabaseNotice /> : bands.length === 0 ? (
        <EmptyState title="No salary records for these filters" body="No matching published salary records are available. ZibaHub does not fill missing markets or pay periods with invented figures." href="/calculators" action="Open calculators" />
      ) : (
        <>
          <section className="zh-salary-chart-panel zh-salary-video-chart" aria-labelledby="salary-chart-heading">
            <div className="zh-section-heading">
              <div><span className="zh-guide-label">SALARY RANGE OVERVIEW</span><h2 id="salary-chart-heading">Published salary ranges</h2></div>
              <p>Each mini-chart shows one source record. Values are not compared across different currencies or locations.</p>
            </div>
            <div className="zh-salary-record-grid">
              {recordCharts.map((band) => {
                const maxValue = Math.max(1, band.highCents);
                const values = [
                  { label: "Low", value: band.lowCents },
                  { label: "Mid", value: band.midCents },
                  { label: "High", value: band.highCents },
                ];
                return (
                  <article className="zh-salary-record-chart" key={band.id}>
                    <div className="zh-salary-record-heading">
                      <strong>{band.trade?.name || "Trade salary record"}</strong>
                      <span>{band.country}{band.region ? ` · ${band.region}` : ""}</span>
                      <small>{band.experience}</small>
                    </div>
                    <div className="zh-salary-range-bars">
                      {values.map((item) => (
                        <div className="zh-salary-range-bar" key={item.label}>
                          <strong>{money(item.value, band.currency)}</strong>
                          <span className={`zh-salary-bar-fill ${item.label.toLowerCase()}`} style={{ height: `${Math.max(8, Math.round((item.value / maxValue) * 100))}%` }} />
                          <b>{item.label}</b>
                        </div>
                      ))}
                    </div>
                    <p className="zh-salary-record-note">{band.currency} · {band.sourceNote}</p>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="zh-salary-table-section">
            <div className="zh-section-heading">
              <h2>Trade Salary Comparison</h2>
              <p>Full published records with their market, experience level and source notes.</p>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Trade</th><th>Place</th><th>Experience</th><th>Low</th><th>Mid</th><th>High</th><th>Source note</th></tr></thead>
                <tbody>
                  {bands.map((band) => (
                    <tr key={band.id}>
                      <td>{band.trade ? <Link href={`/salaries/${band.trade.slug}`}>{band.trade.name}</Link> : "Trade"}</td>
                      <td>{[band.city, band.region, band.country].filter(Boolean).join(", ")}</td>
                      <td>{band.experience}</td>
                      <td>{money(band.lowCents, band.currency)}</td>
                      <td>{money(band.midCents, band.currency)}</td>
                      <td>{money(band.highCents, band.currency)}</td>
                      <td>{band.sourceNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
