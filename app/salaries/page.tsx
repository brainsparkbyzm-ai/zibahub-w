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
  return (
    <div className="shell page zh-directory-page zh-page-salaries">
      <h1 className="page-title">Skilled trade salaries by country and experience</h1>
      <p>Bands stored in the database are estimates. They are not official government wage claims. Use the calculators for arithmetic you control.</p>
      <form className="filters glass" action="/salaries">
        <label>Trade<select name="trade" defaultValue={query.trade || ""}><option value="">Any</option>{result.ok ? result.data[1].map((trade) => <option key={trade.id} value={trade.slug}>{trade.name}</option>) : null}</select></label>
        <label>Country<select name="country" defaultValue={query.country || ""}><option value="">Any</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Germany</option><option>France</option><option>Netherlands</option><option>Ireland</option><option>Spain</option><option>Italy</option></select></label>
        <label>City or region<input name="region" defaultValue={query.region || ""} /></label>
        <label>Experience<select name="experience" defaultValue={query.experience || ""}><option value="">Any</option><option>Entry</option><option>Journeyman</option><option>Senior</option></select></label>
        <button className="btn" type="submit">Show bands</button>
      </form>
      <h2>Published salary estimates</h2>
      {!result.ok ? <DatabaseNotice /> : result.data[0].length === 0 ? (
        <>
          <EmptyState title="No published salary bands match this filter" body="We will not invent pay figures. Check these official wage-data sources for current local estimates, and confirm the occupation, region, currency and reference period." href="/calculators" action="Open calculators" />
          <section aria-labelledby="official-wage-sources">
            <h2 id="official-wage-sources">Official wage and earnings sources</h2>
            <div className="grid-3">
              <article className="card"><h3>United States</h3><p>Occupation-level wage estimates, including hourly and annual figures by area.</p><a href="https://www.bls.gov/oes/" target="_blank" rel="noopener noreferrer">BLS Occupational Employment and Wage Statistics ↗</a></article>
              <article className="card"><h3>United Kingdom</h3><p>Annual Survey of Hours and Earnings tables and published earnings statistics.</p><a href="https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours" target="_blank" rel="noopener noreferrer">Office for National Statistics ↗</a></article>
              <article className="card"><h3>Canada</h3><p>Wage reports by occupation and region, including low, median and high wages where available.</p><a href="https://www.jobbank.gc.ca/trend-analysis/search-wages" target="_blank" rel="noopener noreferrer">Government of Canada Job Bank wages ↗</a></article>
              <article className="card"><h3>Germany</h3><p>Explore occupational pay by job title and region using the Federal Employment Agency's atlas.</p><a href="https://web.arbeitsagentur.de/entgeltatlas/" target="_blank" rel="noopener noreferrer">Entgeltatlas ↗</a></article>
              <article className="card"><h3>France</h3><p>Use France Travail's official employment and occupation information to research roles and labour-market context.</p><a href="https://www.francetravail.fr/candidat.html" target="_blank" rel="noopener noreferrer">France Travail ↗</a></article>
            </div>
          </section>
        </>
      ) : (
        <div className="table-wrap"><table><thead><tr><th>Trade</th><th>Place</th><th>Experience</th><th>Low</th><th>Mid</th><th>High</th><th>Note</th></tr></thead><tbody>
          {result.data[0].map((band) => <tr key={band.id}><td>{band.trade ? <Link href={`/salaries/${band.trade.slug}`}>{band.trade.name}</Link> : "Trade"}</td><td>{[band.city, band.region, band.country].filter(Boolean).join(", ")}</td><td>{band.experience}</td><td>{money(band.lowCents, band.currency)}</td><td>{money(band.midCents, band.currency)}</td><td>{money(band.highCents, band.currency)}</td><td>{band.sourceNote}</td></tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
