import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { money } from "@/lib/format";
import { SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await db.course.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
    include: { provider: true, trade: true, company: true },
  });

  if (!course) {
    return {
      ...pageMeta({
        title: "Training Course Not Found | ZibaHub",
        description: "Explore skilled-trade training and career development courses on ZibaHub.",
        path: `/training/${slug}`,
      }),
      robots: { index: false, follow: true },
    };
  }

  const description = course.description
    .replace(/[#*_`>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return pageMeta({
    title: `${course.title} | ZibaHub`,
    description: description || `Explore ${course.title} training on ZibaHub.`,
    path: `/training/${slug}`,
  });
}
export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await db.course.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { provider: true, trade: true, company: true } });
  if (!course) notFound();
  return (
    <div className="shell page zh-detail-page zh-course-detail">
      <p className="kicker">{course.trade?.name || "Training"}</p>
      <h1 className="page-title">{course.title}</h1>
      <p>{course.company?.name || course.provider?.name || "Training provider"} · {course.delivery} · {course.duration || "Duration not listed"} · {course.priceCents != null ? money(course.priceCents, course.currency) : "Price not listed"} {course.isSeed ? <SampleBadge /> : null}</p>
      {course.featuredUntil && course.featuredUntil > new Date() ? <p className="badge">Sponsored training placement · Featured through {course.featuredUntil.toLocaleDateString("en-US")}</p> : null}
      {course.certification ? <p>Certification: {course.certification}</p> : null}
      <article className="prose card" dangerouslySetInnerHTML={{ __html: renderMarkdown(course.description) }} />
      {course.affiliateUrl ? <p><a className="btn" href={`/api/affiliate/course/${course.slug}`}>Continue to provider</a></p> : course.url ? <p><a className="btn" href={course.url} rel="nofollow noopener noreferrer">Provider site</a></p> : <div className="notice">No provider or affiliate URL is configured.</div>}
    </div>
  );
}

