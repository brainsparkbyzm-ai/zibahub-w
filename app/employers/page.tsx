import Link from "next/link";
import { db } from "@/lib/db";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trade Employers | Companies Hiring on ZibaHub", description: "Discover companies hiring electricians, plumbers, HVAC technicians, welders and construction professionals. Explore employer profiles or recruit skilled trade candidates on ZibaHub.", path: "/employers" });

export default async function EmployersPage() {
  const result = await load(() => db.company.findMany({ where: { status: "PUBLISHED" }, include: { _count: { select: { jobs: true } } }, orderBy: { name: "asc" } }));
  return (
    <div className="shell page zh-directory-page zh-page-employers">
      <h1 className="page-title">Skilled Trade Employers</h1>
      <p>Explore companies recruiting electricians, plumbers, HVAC technicians, welders, mechanics, construction professionals and other skilled workers. Review each published company profile for its location and current vacancies.</p>
      <p>Hiring teams can <Link href="/for-employers">create an employer account on ZibaHub</Link> to build a company presence, publish relevant vacancies and reach candidates searching by trade and location. Keep company details, job requirements, pay information and application instructions accurate and up to date.</p>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No published employers yet" body="Published company profiles will appear here when employers complete registration and their profiles are approved. Employers can get started by creating an account." href="/for-employers" action="Recruit on ZibaHub" /> : (
        <>
          <div className="grid-3">{result.data.map((company) => <article key={company.id} className="card"><h3><Link href={`/employers/${company.slug}`}>{company.name}</Link></h3><p>{[company.city, company.country].filter(Boolean).join(", ")} · {company._count.jobs} jobs {company.isSeed ? <SampleBadge /> : null}</p></article>)}</div>
          <section className="prose">
            <h2>What to look for in an employer profile</h2>
            <p>Before applying, check the company's operating location, the specific trade and experience requested, any required licences or safety credentials, the stated employment type and how applications are handled. Contact details and external application links should match the employer's official recruitment information.</p>
            <h2>Recruit skilled trade candidates</h2>
            <p>ZibaHub connects employer visibility with trade-focused job discovery and career resources. <Link href="/for-employers">Explore employer plans and posting options</Link>, or <Link href="/jobs">browse current skilled trade vacancies</Link> to see how listings are presented to candidates.</p>
          </section>
        </>
      )}
    </div>
  );
}
