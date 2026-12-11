import Link from "next/link";
import { listGuides } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { guideCategories } from "@/config/navigation";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Skilled Trades Career Guides", description: "Read practical trade career guides on apprenticeships, certifications, salaries, interviews and choosing your next skilled-trade role.", path: "/guides" });

export default async function GuidesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const category = Array.isArray(raw.category) ? raw.category[0] : raw.category;
  const result = await load(() => listGuides(category));
  return (
    <div className="shell page zh-directory-page zh-page-guides">
      <h1 className="page-title">Guides</h1>
      <p>Use these guides to understand trade career options, compare training routes and prepare for the next step in your working life. Topics include career planning, trade skills, certification, pay, interviews, tools and apprenticeships.</p>
      <p>Requirements are not identical across the United States, the United Kingdom and Canada. Check the regulator or recognised industry body for the place where you plan to work, and use the <Link href="/trades">trade directory</Link>, <Link href="/apprenticeships">apprenticeship listings</Link> and <Link href="/salaries">salary context</Link> alongside each guide.</p>
      <section className="prose" aria-labelledby="make-a-trade-career-plan">
        <h2 id="make-a-trade-career-plan">Build a practical plan for your trade career</h2>
        <p>Start by identifying the work you want to do and the environment that suits you. Residential repairs, commercial projects, industrial maintenance and new construction can involve different tools, schedules, safety requirements and experience. Compare the day-to-day duties in real vacancies rather than relying on a job title alone.</p>
        <div className="grid-3">
          <article className="card">
            <h3>1. Understand entry requirements</h3>
            <p>Check whether your chosen occupation requires an apprenticeship, recognised qualification, licence, safety training or documented experience. Rules can vary by country, state, province and trade, so confirm them with the relevant regulator or recognised training body.</p>
            <Link href="/trades">Explore trade pathways</Link>
          </article>
          <article className="card">
            <h3>2. Compare training routes</h3>
            <p>Compare course content, practical hours, assessment, provider recognition, cost and the qualifications awarded. Ask how the training connects to local employer requirements before paying for a course or changing career direction.</p>
            <Link href="/training">Explore training options</Link>
          </article>
          <article className="card">
            <h3>3. Prepare for real vacancies</h3>
            <p>Match your experience to the duties listed by employers. Check the work location, pay period, shift pattern, employment type, required certificates and application route. Keep your CV accurate and verify the vacancy before sharing personal documents.</p>
            <Link href="/jobs">Browse skilled-trade jobs</Link>
          </article>
        </div>
        <h3>Compare the full career picture</h3>
        <p>Apprenticeships can combine supervised work with structured learning; experienced-worker routes may require evidence of prior skills or assessment. Pay figures also need context: compare the same currency and pay period, and check whether figures are hourly, annual, before tax or based on a particular region. Use ZibaHub's <Link href="/apprenticeships">apprenticeship directory</Link> and <Link href="/salaries">salary information</Link> as starting points, then confirm current details with the employer, training provider or official authority.</p>
      </section>
      <div className="chips">{guideCategories.map((item) => <Link key={item} className="chip" href={`/guides?category=${encodeURIComponent(item)}`}>{item}</Link>)}</div>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? (
        <>
          <EmptyState title="No ZibaHub guides published yet" body="Our editorial library is being prepared. In the meantime, use these official career-information resources; they are external sources, not ZibaHub-published articles." />
          <section aria-labelledby="official-career-resources">
            <h2 id="official-career-resources">Official career research resources</h2>
            <div className="grid-3">
              <article className="card"><h3>United States</h3><p>Explore occupation profiles, typical duties, work environments and outlook from the US Bureau of Labor Statistics.</p><a href="https://www.bls.gov/ooh/" target="_blank" rel="noopener noreferrer">BLS Occupational Outlook Handbook ↗</a></article>
              <article className="card"><h3>United Kingdom</h3><p>Review job profiles, skills, qualifications and routes into different occupations.</p><a href="https://nationalcareers.service.gov.uk/explore-careers" target="_blank" rel="noopener noreferrer">National Careers Service ↗</a></article>
              <article className="card"><h3>Canada</h3><p>Research career profiles, duties, requirements and labour-market information by occupation.</p><a href="https://www.jobbank.gc.ca/career-planning" target="_blank" rel="noopener noreferrer">Job Bank career planning ↗</a></article>
            </div>
          </section>
        </>
      ) : (
        <div className="list">{result.data.map((guide) => <article key={guide.id} className="card"><span className="badge">{guide.category}</span><h2><Link href={`/guides/${guide.slug}`}>{guide.title}</Link></h2><p>{guide.excerpt} {guide.isSeed ? <SampleBadge /> : null}</p></article>)}</div>
      )}
    </div>
  );
}
