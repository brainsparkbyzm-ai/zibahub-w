import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import Link from "next/link";
import { EmptyState } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trade = await db.trade.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
    include: { salaryBands: { where: { isSeed: false } } },
  });

  if (!trade || trade.salaryBands.length === 0) {
    return {
      ...pageMeta({
        title: "Salary Guide Not Found | ZibaHub",
        description: "Explore skilled-trade salary guides and pay estimates on ZibaHub.",
        path: `/salaries/${slug}`,
      }),
      robots: { index: false, follow: true },
    };
  }

  const countries = [...new Set(trade.salaryBands.map((band) => band.country))];
  const description = `Explore ${trade.name} salary estimates, experience levels and pay ranges${countries.length ? ` in ${countries.join(", ")}` : ""}. Compare skilled-trade pay on ZibaHub.`;

  return pageMeta({
    title: `${trade.name} Salary Guide | Pay Ranges | ZibaHub`,
    description: description.slice(0, 160),
    path: `/salaries/${slug}`,
  });
}
export default async function TradeSalaryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trade = await db.trade.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { salaryBands: { where: { isSeed: false } } } });
  if (!trade) notFound();
  return (
    <div className="shell page zh-detail-page zh-salary-detail">
      <p className="kicker">Salary guide</p>
      <h1 className="page-title">{trade.name} pay context</h1>
      <p className="muted">These rows are stored estimates. {trade.salaryBands.some((band) => band.isSeed) ? "Sample rows are not a wage survey." : ""}</p>
      {trade.salaryBands.length === 0 ? (
        <EmptyState title="No salary bands stored" body="Use the trade calculators to model hourly, overtime, and annual pay." href="/calculators" action="Run a calculator" />
      ) : (
        <>
          <div className="list">{trade.salaryBands.map((band) => <article key={band.id} className="card"><strong>{band.country}</strong> · {band.experience}<p>{money(band.lowCents, band.currency)} – {money(band.highCents, band.currency)}. {band.sourceNote}</p></article>)}</div>
          <div className="row" style={{ marginTop: 18 }}>
            <Link className="btn btn-amber" href="/calculators">Run a calculator</Link>
            <Link className="btn btn-ghost" href="/salaries">All salary bands</Link>
          </div>
        </>
      )}
    </div>
  );
}

