import Link from "next/link";
import { db } from "@/lib/db";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";
import { hasPublishedDirectoryContent } from "@/lib/site-indexability";

export async function generateMetadata() {
  const metadata = pageMeta({ title: "Skilled Trades Employers & Hiring Companies | ZibaHub", description: "Find companies hiring skilled tradespeople. Explore employer profiles, vacancies and locations, or list your business on ZibaHub.", path: "/employers" });
  const count = await db.company.count({ where: { status: "PUBLISHED", isSeed: false } }).catch(() => 0);
  return hasPublishedDirectoryContent(count) ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default async function EmployersPage() {
  const result = await load(() => db.company.findMany({ where: { status: "PUBLISHED", isSeed: false }, include: { _count: { select: { jobs: true } } }, orderBy: [{ featuredUntil: { sort: "desc", nulls: "last" } }, { name: "asc" }] }));
  return (
    <div className="shell page zh-directory-page zh-page-employers">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Hiring directory</p>
          <h1 className="page-title">Employers</h1>
          <p className="jobs-intro">Explore companies with published skilled-trade vacancies, review their listed locations and open roles, or <Link href="/for-employers">list your company and recruit on ZibaHub</Link>.</p>
          <p className="jobs-intro">Employer profiles help candidates see which companies are advertising on the platform and browse the roles attached to each profile. Check each vacancy for its original application instructions, work location, pay currency, required qualifications and closing date before applying.</p>
          <p className="jobs-intro">Hiring teams can use ZibaHub to introduce their business to tradespeople, publish relevant vacancies and manage applications. Company profiles and vacancies are subject to publication review; candidates should confirm role details directly with the employer.</p>
        </div>
      </header>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No published employers" body="Company profiles appear after an admin publishes them." href="/sign-up" action="Create an employer account" /> : (
        <div className="grid-3">{result.data.map((company) => <article key={company.id} className="card"><h2><Link href={`/employers/${company.slug}`}>{company.name}</Link></h2><p>{[company.city, company.country].filter(Boolean).join(", ")} · {company._count.jobs} jobs {company.isSeed ? <SampleBadge /> : null}</p>{company.featuredUntil && company.featuredUntil > new Date() ? <p className="badge">Sponsored employer profile</p> : null}</article>)}</div>
      )}
    </div>
  );
}
