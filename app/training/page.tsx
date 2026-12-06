import Link from "next/link";
import { listCourses } from "@/services/content";
import { db } from "@/lib/db";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { money } from "@/lib/format";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Trade Training Courses & Certifications", description: "Compare skilled-trade courses and certifications by trade, country and delivery format. Check provider details, fees and qualification outcomes.", path: "/training" });

export default async function TrainingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const query = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value || ""]));
  const result = await load(() => Promise.all([listCourses(query), db.certification.findMany({ where: { status: "PUBLISHED", isSeed: false }, take: 20 })]));
  return (
    <div className="shell page zh-directory-page zh-page-training">
      <h1 className="page-title">Training and certifications</h1>
      <p>Compare published courses by trade, country and delivery format. Where information is available, a listing shows the provider, duration, price, delivery method and certification details. Course availability and fees can change, so confirm them directly with the provider before enrolling.</p>
      <p>A certificate or course title does not automatically mean that a licence is recognised in every country. Check the relevant regulator, apprenticeship authority or industry body for your intended workplace. For reference, see <a href="https://www.citb.co.uk/funding-support" target="_blank" rel="noopener noreferrer">CITB training and funding information</a> in the UK and <a href="https://red-seal.ca/eng/resources/related-sites.shtml" target="_blank" rel="noopener noreferrer">Canadian Red Seal trade resources</a>.</p>
      <form className="filters glass" action="/training">
        <label><span>Trade</span><input name="trade" defaultValue={query.trade || ""} /></label>
        <label><span>Country</span><input name="country" defaultValue={query.country || ""} /></label>
        <label><span>Delivery</span><select name="delivery" defaultValue={query.delivery || ""}><option value="">Any</option><option value="Online">Online</option><option value="In person">In person</option><option value="Hybrid">Hybrid</option></select></label>
        <button className="btn" type="submit">Filter</button>
      </form>
      {!result.ok ? <DatabaseNotice /> : (
        <>
          <h2>Available courses</h2>
          {result.data[0].length === 0 ? (
            <>
              <EmptyState title="No ZibaHub courses published yet" body="We do not list a course until a provider and its details can be checked. These official directories can help you find current training in the meantime." />
              <div className="grid-3">
                <article className="card"><h3>United States</h3><p>Find registered apprenticeship pathways that combine paid work and structured learning.</p><a href="https://www.apprenticeship.gov/apprenticeship-job-finder" target="_blank" rel="noopener noreferrer">Apprenticeship Job Finder ↗</a></article>
                <article className="card"><h3>United Kingdom</h3><p>Search apprenticeship vacancies and review eligibility and application information.</p><a href="https://www.gov.uk/apply-apprenticeship" target="_blank" rel="noopener noreferrer">Find an apprenticeship ↗</a></article>
                <article className="card"><h3>Canada</h3><p>Explore Red Seal trades, apprenticeship pathways and official trade resources.</p><a href="https://red-seal.ca/eng/resources/related-sites.shtml" target="_blank" rel="noopener noreferrer">Red Seal resources ↗</a></article>
              </div>
            </>
          ) : <div className="grid-3">{result.data[0].map((course) => <article key={course.id} className="card"><h3><Link href={`/training/${course.slug}`}>{course.title}</Link></h3><p>{course.provider?.name || "Provider"} · {course.delivery} · {course.priceCents != null ? money(course.priceCents, course.currency) : "Price not listed"}</p></article>)}</div>}
          <h2>Certifications</h2>
          {result.data[1].length ? <div className="list">{result.data[1].map((item) => <article key={item.id} className="card"><h3>{item.name}</h3><p>{item.body} · {item.country}</p><p>{item.description}</p></article>)}</div> : <EmptyState title="No certifications published" body="Verified certification providers and admins can publish recognized programmes here. Check the relevant trade regulator before enrolling." href="/apprenticeships" action="Explore apprenticeships" /> }
        </>
      )}
    </div>
  );
}
