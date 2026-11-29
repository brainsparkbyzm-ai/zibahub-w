import Link from "next/link";
import { db } from "@/lib/db";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trade Employers | Companies Hiring on ZibaHub", description: "Discover companies hiring electricians, plumbers, HVAC technicians, welders and construction professionals. Explore employer profiles or recruit skilled trade candidates on ZibaHub.", path: "/employers" });

export default async function EmployersPage() {
  const result = await load(() => db.company.findMany({ where: { status: "PUBLISHED" }, include: { _count: { select: { jobs: { where: { status: "ACTIVE", OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } } } } }, orderBy: { name: "asc" } }));
  return (
    <div className="shell page zh-directory-page zh-page-employers">
      <h1 className="page-title">Skilled Trade Employers</h1>
      <p>Explore companies recruiting electricians, plumbers, HVAC technicians, welders, mechanics, construction professionals and other skilled workers. Review each published company profile for its location and current vacancies.</p>
      <p>Hiring teams can <Link href="/for-employers">create an employer account on ZibaHub</Link> to build a company presence, publish relevant vacancies and reach candidates searching by trade and location. Keep company details, job requirements, pay information and application instructions accurate and up to date.</p>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No published employers yet" body="Published company profiles will appear here when employers complete registration and their profiles are approved. Employers can get started by creating an account." href="/for-employers" action="Recruit on ZibaHub" /> : (
        <>
          <h2>Published employer profiles</h2>
          <div className="grid-3">{result.data.map((company) => <article key={company.id} className="card"><h3><Link href={`/employers/${company.slug}`}>{company.name}</Link></h3><p>{[company.city, company.country].filter(Boolean).join(", ")} · {company._count.jobs} jobs {company.isSeed ? <SampleBadge /> : null}</p></article>)}</div>
        </>
      )}
      <section className="prose">
        <h2>Find employers by trade and location</h2>
        <p>Skilled-trade hiring varies by region. Employers may recruit electricians, HVAC and refrigeration technicians, plumbers, welders, carpenters, mechanics, roofers, equipment operators and construction teams. Compare the location and duties in each vacancy rather than relying on a broad job title alone. Candidates should check whether a role is on-site, hybrid or remote and whether travel between worksites is expected.</p>
        <p>ZibaHub serves job discovery across the United States, the United Kingdom, Canada and European markets. Licensing, apprenticeship routes, safety cards and qualification recognition differ between countries and sometimes between states or regions. Read the vacancy carefully and confirm any required local certification with the employer or relevant authority before accepting work.</p>
        <h2>What candidates should check before applying</h2>
        <p>Review the employer profile, work location, responsibilities, experience level, employment type, pay currency and pay period. A salary may be hourly, daily or annual; compare like with like and account for local taxes, benefits and living costs. Check whether the application is handled on ZibaHub or on the employer's own recruitment website. Never pay a recruiter to secure a job and be cautious if a listing requests sensitive financial information before a legitimate hiring process.</p>
        <h2>How employers can recruit on ZibaHub</h2>
        <p>Hiring teams can <Link href="/for-employers">create an employer account</Link>, complete a company profile and submit relevant vacancies for review. Clear listings should identify the actual work location, trade or occupation, day-to-day duties, required licences, experience, employment arrangement, realistic compensation and application steps. Keep vacancies current, close roles that have been filled and use an official company contact so candidates can verify the opportunity.</p>
        <p>Explore <Link href="/jobs">current skilled-trade vacancies</Link>, compare <Link href="/salaries">trade salary information</Link> and browse <Link href="/apprenticeships">apprenticeship opportunities</Link> to plan the next step in a skilled career.</p>
      </section>
    </div>
  );
}
