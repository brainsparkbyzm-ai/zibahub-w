import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { JobList } from "@/components/jobs/JobList";
import { pageMeta } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await db.company.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
  });

  if (!company) {
    return { ...pageMeta({
      title: "Employer Not Found | ZibaHub",
      description: "Explore skilled-trade employers and career opportunities on ZibaHub.",
      path: `/employers/${slug}`,
    }), robots: { index: false, follow: true } };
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
  const company = await db.company.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { jobs: { where: { status: "ACTIVE", isSeed: false, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }, include: { company: true, trade: true } } } });
  if (!company) notFound();
  return (
    <div className="shell page">
      <h1 className="page-title">{company.name}</h1>
      <p>{[company.city, company.region, company.country].filter(Boolean).join(", ")}</p>
      <p>{company.description}</p>
      {company.website ? <p><a href={company.website} rel="nofollow noopener noreferrer">Website</a></p> : null}
      {company.jobs.length ? <JobList jobs={company.jobs} /> : <p>No active jobs.</p>}
    </div>
  );
}

