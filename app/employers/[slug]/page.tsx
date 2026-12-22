import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { JobList } from "@/components/jobs/JobList";
import { EmptyState, SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await db.company.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
  });

  if (!company) {
    return {
      ...pageMeta({
        title: "Employer Not Found | ZibaHub",
        description: "Explore skilled-trade employers and career opportunities on ZibaHub.",
        path: `/employers/${slug}`,
      }),
      robots: { index: false, follow: true },
    };
  }

  const description = (company.description || `Explore jobs and company information for ${company.name} on ZibaHub.`)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return pageMeta({
    title: `${company.name} | Employer Profile | ZibaHub`,
    description,
    path: `/employers/${slug}`,
  });
}
export default async function EmployerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await db.company.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { jobs: { where: { status: "ACTIVE" }, include: { company: true, trade: true } } } });
  if (!company) notFound();
  return (
    <div className="shell page zh-detail-page zh-employer-detail">
      <h1 className="page-title">{company.name}</h1>
      <p>{[company.city, company.region, company.country].filter(Boolean).join(", ")} {company.isSeed ? <SampleBadge /> : null}</p>
      {company.featuredUntil && company.featuredUntil > new Date() ? <p className="badge">Sponsored employer placement · Featured through {company.featuredUntil.toLocaleDateString("en-US")}</p> : null}
      {company.isSeed ? <div className="notice">Sample employer. Not a verified company.</div> : null}
      <div className="card">
        <p>{company.description}</p>
        {company.website ? <p><a className="btn-line" href={company.website} rel="nofollow noopener noreferrer">Visit website</a></p> : null}
      </div>
      <h2>Open positions</h2>
      {company.jobs.length ? <JobList jobs={company.jobs} /> : <EmptyState title="No active jobs" body="This employer has no open roles listed right now." href="/jobs" action="Browse all jobs" />}
    </div>
  );
}

