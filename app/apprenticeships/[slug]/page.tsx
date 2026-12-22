import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await db.apprenticeship.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
    include: { trade: true },
  });

  if (!item) {
    return {
      ...pageMeta({
        title: "Apprenticeship Not Found | ZibaHub",
        description: "Explore skilled-trade apprenticeships and career opportunities on ZibaHub.",
        path: `/apprenticeships/${slug}`,
      }),
      robots: { index: false, follow: true },
    };
  }

  const description = (item.description || `Explore the ${item.title} apprenticeship programme on ZibaHub.`)
    .replace(/[#*_`>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return pageMeta({
    title: `${item.title} | Apprenticeship | ZibaHub`,
    description: description || `Explore the ${item.title} apprenticeship programme on ZibaHub.`,
    path: `/apprenticeships/${slug}`,
  });
}
export default async function ApprenticeshipPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await db.apprenticeship.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { trade: true } });
  if (!item) notFound();
  return (
    <div className="shell page zh-detail-page zh-apprenticeship-detail">
      <p className="kicker">{item.trade?.name || "Apprenticeship"}</p>
      <h1 className="page-title">{item.title}</h1>
      <p className="muted">{item.providerName} · {[item.city, item.country].filter(Boolean).join(", ")} · {item.duration || "Duration not listed"} · {item.paid ? "Paid" : "Unpaid"} {item.isSeed ? <SampleBadge /> : null}</p>
      {item.isSeed ? <div className="notice">Sample programme. Not a verified opening.</div> : null}
      <article className="prose card" dangerouslySetInnerHTML={{ __html: renderMarkdown(item.description) }} />
      {item.requirements ? <section className="card"><h2>Entry requirements</h2><p>{item.requirements}</p></section> : null}
      {item.wageNote ? <section className="card"><h2>Pay and wage notes</h2><p>{item.wageNote}</p></section> : null}
      {item.applicationUrl ? <p style={{ marginTop: 18 }}><a className="btn btn-amber" href={item.applicationUrl} rel="nofollow noopener noreferrer">Provider application</a></p> : <div className="notice">No external application URL is configured.</div>}
    </div>
  );
}

