import Link from "next/link";
import { db } from "@/lib/db";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trades Employers & Hiring Companies | ZibaHub", description: "Explore companies with published skilled-trade vacancies on ZibaHub. Review employer profiles, job locations and current openings, or create a company profile to hire.", path: "/employers" });

export default async function EmployersPage() {
  const result = await load(() => db.company.findMany({ where: { status: "PUBLISHED" }, include: { _count: { select: { jobs: true } } }, orderBy: { name: "asc" } }));
  return (
    <div className="shell page zh-directory-page zh-page-employers">
      <h1 className="page-title">Employers</h1>
      <p>Explore companies with published skilled-trade vacancies, review their listed locations and open roles, or <Link href="/for-employers">list your company and recruit on ZibaHub</Link>.</p>
      <p>Employer profiles help candidates see which companies are advertising on the platform and browse the roles attached to each profile. Check each vacancy for its original application instructions, work location, pay currency, required qualifications and closing date before applying.</p>
      <p>Hiring teams can use ZibaHub to introduce their business to tradespeople, publish relevant vacancies and manage applications. Company profiles and vacancies are subject to publication review; candidates should confirm role details directly with the employer.</p>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No published employers" body="Company profiles appear after an admin publishes them." href="/sign-up" action="Create an employer account" /> : (
        <div className="grid-3">{result.data.map((company) => <article key={company.id} className="card"><h3><Link href={`/employers/${company.slug}`}>{company.name}</Link></h3><p>{[company.city, company.country].filter(Boolean).join(", ")} · {company._count.jobs} jobs {company.isSeed ? <SampleBadge /> : null}</p></article>)}</div>
      )}
    </div>
  );
}
