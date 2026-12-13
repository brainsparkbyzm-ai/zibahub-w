import Image from "next/image";
import Link from "next/link";
import { publishedTrades, salaryBands } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Explore Skilled Trades & Career Paths | ZibaHub",
  description: "Explore skilled-trade careers, published salary records, apprenticeships and current job opportunities across ZibaHub markets.",
  path: "/trades",
});

const categoryOptions = [
  { value: "electrical", label: "Electrical" },
  { value: "hvac", label: "HVAC & Climate" },
  { value: "plumbing", label: "Plumbing" },
  { value: "welding", label: "Welding & Fabrication" },
  { value: "carpentry", label: "Carpentry & Finishing" },
  { value: "construction", label: "Construction" },
];

const categoryTerms: Record<string, string[]> = {
  electrical: ["electric"],
  hvac: ["hvac", "heating", "ventilation", "refrigeration"],
  plumbing: ["plumb", "pipe"],
  welding: ["weld", "fabricat"],
  carpentry: ["carpent", "joiner", "cabinet", "finish"],
  construction: ["construct", "mason", "roofer", "heavy-equipment", "painter"],
};

const tradeImages: Record<string, string> = {
  electrician: "/brand/guide-electrician.jpg",
  "hvac-technician": "/brand/hero-worker.jpg",
  plumber: "/brand/guide-tools.jpg",
  welder: "/brand/guide-tools.jpg",
  carpenter: "/brand/hero-worker.jpg",
  "construction-worker": "/brand/guide-tools.jpg",
  "heavy-equipment-operator": "/brand/hero-worker.jpg",
  "industrial-maintenance": "/brand/guide-electrician.jpg",
  roofer: "/brand/hero-worker.jpg",
  mechanic: "/brand/guide-tools.jpg",
  "painter-decorator": "/brand/guide-resume.jpg",
  mason: "/brand/guide-tools.jpg",
};

function tradeImage(slug: string) {
  return tradeImages[slug] || "/brand/guide-tools.jpg";
}

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value || ""]),
  );
  const result = await load(() => Promise.all([publishedTrades(), salaryBands({})]));
  const trades = result.ok ? result.data[0] : [];
  const bands = result.ok ? result.data[1] : [];
  const search = (query.q || "").trim().toLowerCase();
  const category = query.category || "";
  const selectedTrade = query.trade || "";

  const visibleTrades = trades.filter((trade) => {
    const haystack = `${trade.name} ${trade.summary} ${trade.description}`.toLowerCase();
    const matchesSearch = !search || haystack.includes(search);
    const matchesTrade = !selectedTrade || trade.slug === selectedTrade;
    const terms = categoryTerms[category];
    const matchesCategory = !terms || terms.some((term) => haystack.includes(term));
    return matchesSearch && matchesTrade && matchesCategory;
  });

  const selectedCategory = categoryOptions.find((item) => item.value === category)?.label;

  return (
    <div className="shell page zh-directory-page zh-page-trades zh-trades-marketplace">
      <header className="zh-trades-hero-video">
        <div className="zh-trades-hero-inner">
          <p className="kicker">Home / Trades Directory</p>
          <h1 className="page-title">Explore Skilled Trades</h1>
          <p>Discover career pathways, published salary records and active opportunities across the trade directory.</p>
          <form className="zh-trades-search" action="/trades">
            <label className="zh-trades-keyword">
              <span>Search trades</span>
              <input name="q" type="search" placeholder="Search trades, skills, or certifications..." defaultValue={query.q || ""} />
            </label>
            <label>
              <span>Category</span>
              <select name="category" defaultValue={category}>
                <option value="">All categories</option>
                {categoryOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label>
              <span>Trade</span>
              <select name="trade" defaultValue={selectedTrade}>
                <option value="">All trades</option>
                {trades.map((trade) => <option key={trade.id} value={trade.slug}>{trade.name}</option>)}
              </select>
            </label>
            <button className="btn btn-amber" type="submit">Search Trades <span aria-hidden="true">→</span></button>
          </form>
          <nav className="zh-trades-quick-links" aria-label="Popular trade categories">
            {categoryOptions.map((item) => (
              <Link key={item.value} href={`/trades?category=${item.value}`} aria-current={category === item.value ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <section className="zh-trades-directory-video" aria-labelledby="trade-directory-title">
        <div className="zh-trades-directory-heading">
          <div>
            <span className="zh-guide-label">TRADE DIRECTORY</span>
            <h2 id="trade-directory-title">
              {selectedCategory ? `${selectedCategory} Trades` : "Browse All Skilled Trades"}
              <span> ({visibleTrades.length} {visibleTrades.length === 1 ? "category" : "categories"})</span>
            </h2>
            <p>{search || category || selectedTrade ? "Published trades matching your filters." : "Explore published trade categories and follow each career into jobs, training and salary context."}</p>
          </div>
          <span className="zh-trades-total">{visibleTrades.length} published {visibleTrades.length === 1 ? "trade" : "trades"}</span>
        </div>

        {!result.ok ? <DatabaseNotice /> : visibleTrades.length === 0 ? (
          <EmptyState title="No matching trades" body="Try another trade name or category. Only published trade profiles are shown." href="/trades" action="Clear filters" />
        ) : (
          <div className="zh-trade-directory-grid zh-trade-directory-video-grid">
            {visibleTrades.map((trade) => {
              const tradeBands = bands.filter((band) => band.tradeId === trade.id);
              const payRecord = tradeBands[0];
              return (
                <article className="zh-trade-directory-card zh-trade-card-video" key={trade.id}>
                  <Link className="zh-trade-card-image" href={`/trades/${trade.slug}`} aria-label={`Explore ${trade.name}`}>
                    <Image src={tradeImage(trade.slug)} alt={`${trade.name} trade work`} width={640} height={360} />
                  </Link>
                  <div className="zh-trade-card-content">
                    <h3><Link href={`/trades/${trade.slug}`}>{trade.name}</Link></h3>
                    <p>{trade.summary}</p>
                    {payRecord ? (
                      <div className="zh-trade-pay-record">
                        <strong>{money(payRecord.lowCents, payRecord.currency)} – {money(payRecord.highCents, payRecord.currency)}</strong>
                        <small>{payRecord.country} · {payRecord.experience} · Published record</small>
                      </div>
                    ) : (
                      <div className="zh-trade-pay-record zh-trade-pay-unavailable">
                        <strong>Salary data not listed</strong>
                        <small>Check this trade's page for published information.</small>
                      </div>
                    )}
                    <div className="zh-trade-card-actions">
                      <Link href={`/jobs?trade=${trade.slug}`}>Explore Jobs <span aria-hidden="true">→</span></Link>
                      <Link href={`/trades/${trade.slug}`}>Career details</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="zh-trades-quiz-video">
        <div>
          <span className="zh-guide-label">CAREER PLANNING</span>
          <h2>Not sure which trade is right for you?</h2>
          <p>Compare the work, training routes and published salary context before choosing your next step.</p>
        </div>
        <div className="zh-trades-quiz-actions">
          <Link className="btn btn-amber" href="/apprenticeships">Explore apprenticeships</Link>
          <Link className="zh-text-link" href="/salaries">Compare salary records →</Link>
        </div>
      </section>
    </div>
  );
}
