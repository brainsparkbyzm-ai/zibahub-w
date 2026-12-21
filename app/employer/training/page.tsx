import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { ApiForm } from "@/components/forms/ApiForm";
import { employerMarketCountries } from "@/lib/employer-pricing";
import { money, titleCaseEnum } from "@/lib/format";
import { EmptyState } from "@/components/ui/States";

export default async function EmployerTrainingPage() {
  const user = await getCurrentUser();
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id } }) : null;
  const [courses, trades] = company
    ? await Promise.all([
        db.course.findMany({ where: { companyId: company.id }, orderBy: { updatedAt: "desc" }, take: 50 }),
        db.trade.findMany({ where: { status: "PUBLISHED" }, orderBy: { name: "asc" } }),
      ])
    : [[], []];

  return (
    <div>
      <h1 className="page-title">Training partner marketplace</h1>
      <p>Submit genuine courses and certifications that help skilled-trades candidates progress. Every course is moderated before it appears publicly; promotion does not bypass review.</p>

      {!company || company.status !== "PUBLISHED" ? (
        <div className="notice">Publish your verified company profile first. <Link href="/employer/billing">Go to company billing</Link>.</div>
      ) : (
        <section className="card" style={{ display: "grid", gap: 12 }}>
          <h2>Submit a training course</h2>
          <ApiForm action="/api/employer/courses" submitLabel="Submit course for review">
            <label>Course title<input name="title" required minLength={4} maxLength={160} /></label>
            <label>Description<textarea name="description" required minLength={80} maxLength={10000} rows={6} /></label>
            <label>Country<select name="country" required defaultValue={company.country || "United States"}>{employerMarketCountries.map((country) => <option key={country}>{country}</option>)}</select></label>
            <label>City (optional)<input name="city" maxLength={100} defaultValue={company.city || ""} /></label>
            <label>Trade<select name="tradeId" defaultValue=""><option value="">All / not specified</option>{trades.map((trade) => <option key={trade.id} value={trade.id}>{trade.name}</option>)}</select></label>
            <label>Delivery<select name="delivery" required defaultValue="Online"><option>Online</option><option>In person</option><option>Hybrid</option></select></label>
            <label>Duration<input name="duration" maxLength={100} placeholder="e.g. 8 weeks or 120 learning hours" /></label>
            <label>Price in local currency (leave blank if free)<input name="price" type="number" min="0" step="0.01" /></label>
            <label>Certification awarded (optional)<input name="certification" maxLength={160} /></label>
            <label>Official course URL (HTTPS)<input name="url" type="url" placeholder="https://yourcompany.example/course" /></label>
          </ApiForm>
        </section>
      )}

      <section style={{ marginTop: 24 }}>
        <h2>Your course submissions</h2>
        {courses.length === 0 ? (
          <EmptyState title="No course submissions" body="Your submitted training courses and moderation decisions will appear here." />
        ) : (
          <div className="list">
            {courses.map((course) => (
              <article key={course.id} className="card" style={{ display: "grid", gap: 6 }}>
                <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{course.title}</strong>
                  <span className="badge">{titleCaseEnum(course.status)}</span>
                </div>
                <p className="muted">{course.country || company?.country || "Country not set"} · {course.delivery} · {course.priceCents != null ? money(course.priceCents, course.currency) : "Price not listed"}</p>
                {course.status === "PUBLISHED" ? (
                  <>
                    {course.featuredUntil && course.featuredUntil > new Date()
                      ? <p className="muted">Featured promotion ends {course.featuredUntil.toLocaleDateString("en-US")}.</p>
                      : <p className="muted">This published course can be promoted for 30 days from the Billing page.</p>}
                    <Link href="/employer/billing">Manage course promotions</Link>
                  </>
                ) : <p className="muted">Course must be approved before it can be promoted or appear in the public training directory.</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
