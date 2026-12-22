import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/format";
import { SampleBadge } from "@/components/ui/States";
import { brand } from "@/config/brand";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await db.guide.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
  });

  if (!guide) {
    return {
      ...pageMeta({ title: "Guide | ZibaHub", description: "Explore skilled-trade career guides on ZibaHub.", path: `/guides/${slug}` }),
      robots: { index: false, follow: true },
    };
  }

  const title = guide.seoTitle || guide.title;
  const description = (guide?.seoDescription || guide?.excerpt || brand.description)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return pageMeta({
    title,
    description,
    path: `/guides/${slug}`,
  });
}
export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await db.guide.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { author: true, trade: true } });
  if (!guide) notFound();
  const related = await db.guide.findMany({ where: { status: "PUBLISHED", isSeed: false, category: guide.category, NOT: { id: guide.id } }, take: 3 });
  const schema = guide.isSeed ? null : { "@context": "https://schema.org", "@type": "Article", headline: guide.title, datePublished: guide.publishedAt?.toISOString(), author: guide.author?.name || "ZibaHub" };
  return (
    <div className="shell page zh-detail-page zh-guide-detail">
      {schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} /> : null}
      <p className="kicker">{guide.category}</p>
      <h1 className="page-title">{guide.title}</h1>
      <p className="muted">{guide.author?.name || "ZibaHub"} · {formatDate(guide.publishedAt)} {guide.isSeed ? <SampleBadge /> : null}</p>
      <article className="prose card" dangerouslySetInnerHTML={{ __html: renderMarkdown(guide.content) }} />
      {related.length ? (
        <section className="card">
          <h2>Related guides</h2>
          <div className="chips">
            {related.map((item) => <Link className="chip" key={item.id} href={`/guides/${item.slug}`}>{item.title}</Link>)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

