import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { AdminActions } from "@/components/admin/AdminActions";
import { ApiForm } from "@/components/forms/ApiForm";
import { EmptyState } from "@/components/ui/States";
import { formatDate, money, salaryRange, titleCaseEnum } from "@/lib/format";
import { getJobPricing } from "@/lib/payments";

const contentStatuses = ["DRAFT", "PENDING", "PUBLISHED", "ARCHIVED", "REJECTED"];

export default async function AdminSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;

  if (section === "users") {
    const rows = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, name: true, email: true, role: true, status: true, emailVerifiedAt: true, createdAt: true },
    });
    return (
      <Section title="Users">
        {rows.length === 0 ? (
          <EmptyState title="No users found" body="Registered accounts will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role & status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <br />
                      <span className="muted">{row.email}</span>
                    </td>
                    <td>
                      {titleCaseEnum(row.role)} · {titleCaseEnum(row.status)}
                      <br />
                      <span className="muted">{row.emailVerifiedAt ? "Verified" : "Unverified"}</span>
                    </td>
                    <td>
                      <AdminActions id={row.id} entity="user" statuses={["ACTIVE", "SUSPENDED", "USER", "EMPLOYER", "ADMIN", "VERIFY"]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    );
  }

  if (section === "employers") {
    const rows = await db.company.findMany({ include: { owner: true }, orderBy: { createdAt: "desc" } });
    return (
      <Section title="Employers">
        {rows.length === 0 ? (
          <EmptyState title="No employer profiles" body="Submitted company profiles will appear here for review." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <br />
                      <span className="muted">
                        {row.owner.email}
                        {row.isSeed ? " · sample" : ""}
                      </span>
                    </td>
                    <td><span className="badge">{titleCaseEnum(row.status)}</span></td>
                    <td><AdminActions id={row.id} entity="company" statuses={contentStatuses} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    );
  }

  if (section === "jobs") {
    const rows = await db.job.findMany({ include: { company: true }, orderBy: { createdAt: "desc" }, take: 100 });
    return (
      <Section title="Jobs">
        {rows.length === 0 ? (
          <EmptyState title="No jobs listed" body="Posted and imported jobs will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Status & tier</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.title}</strong>
                      <br />
                      <span className="muted">
                        {row.externalCompanyName || row.company?.name || "Employer"}
                        {row.isSeed ? " · sample" : ""}
                      </span>
                    </td>
                    <td>{titleCaseEnum(row.status)} · {titleCaseEnum(row.tier)}</td>
                    <td><AdminActions id={row.id} entity="job" statuses={["ACTIVE", "PAUSED", "CLOSED", "REJECTED", "PENDING"]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    );
  }

  if (section === "applications") {
    const rows = await db.application.findMany({ include: { user: true, job: true }, orderBy: { createdAt: "desc" }, take: 100 });
    return (
      <Section title="Applications">
        {rows.length === 0 ? (
          <EmptyState title="No applications yet" body="Candidate job applications will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.user.name} → {row.job.title}</td>
                    <td><span className="badge">{titleCaseEnum(row.status)}</span></td>
                    <td>{formatDate(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    );
  }

  if (section === "trades") {
    const rows = await db.trade.findMany({ orderBy: { name: "asc" } });
    return (
      <Section title="Trades">
        <ApiForm action="/api/admin" submitLabel="Add trade">
          <input type="hidden" name="action" value="trade" />
          <label>Name<input name="name" required /></label>
          <label>Summary<input name="summary" required /></label>
          <label>Description<textarea name="description" required /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No trades added" body="Create a trade above to populate the directory." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Trade</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.name}</strong></td>
                    <td><span className="badge">{titleCaseEnum(row.status)}</span></td>
                    <td><AdminActions id={row.id} entity="trade" statuses={contentStatuses} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    );
  }

  if (section === "categories") {
    const rows = await db.category.findMany({ orderBy: { type: "asc" } });
    return (
      <Section title="Categories">
        <ApiForm action="/api/admin" submitLabel="Add category">
          <input type="hidden" name="action" value="category" />
          <label>Type<input name="type" required /></label>
          <label>Name<input name="name" required /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No categories yet" body="Add a category above." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.name}</strong>
                  <span className="badge">{row.type}</span>
                </div>
                <AdminActions id={row.id} entity="category" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "apprenticeships") {
    const rows = await db.apprenticeship.findMany({ orderBy: { createdAt: "desc" } });
    return (
      <Section title="Apprenticeships">
        <ApiForm action="/api/admin" submitLabel="Add apprenticeship">
          <input type="hidden" name="action" value="apprenticeship" />
          <label>Title<input name="title" required /></label>
          <label>Provider<input name="providerName" required /></label>
          <label>Country<input name="country" required /></label>
          <label>Description<textarea name="description" required /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No apprenticeships yet" body="Add an apprenticeship programme above." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.title}</strong>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="apprenticeship" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "training" || section === "courses") {
    const providers = await db.trainingProvider.findMany();
    const courses = await db.course.findMany({ include: { provider: true } });
    return (
      <Section title="Training">
        <h2>Providers</h2>
        {providers.length === 0 ? (
          <EmptyState title="No training providers" body="Registered training providers will appear here." />
        ) : (
          <div className="zh-admin-lists">
            {providers.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.name}</strong>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="provider" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
        <h2>Courses</h2>
        <ApiForm action="/api/admin" submitLabel="Add course">
          <input type="hidden" name="action" value="course" />
          <label>Title<input name="title" required /></label>
          <label>Description<textarea name="description" required /></label>
          <label>
            Delivery
            <select name="delivery">
              <option>Online</option>
              <option>In person</option>
              <option>Hybrid</option>
            </select>
          </label>
        </ApiForm>
        {courses.length === 0 ? (
          <EmptyState title="No courses yet" body="Add a training course above." />
        ) : (
          <div className="zh-admin-lists">
            {courses.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.title}</strong>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="course" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "guides") {
    const rows = await db.guide.findMany({ orderBy: { updatedAt: "desc" } });
    return (
      <Section title="Guides">
        <ApiForm action="/api/admin" submitLabel="Save guide">
          <input type="hidden" name="action" value="guide" />
          <label>Title<input name="title" required /></label>
          <label>Category<input name="category" required /></label>
          <label>Excerpt<textarea name="excerpt" required /></label>
          <label>Content<textarea name="content" required /></label>
          <label>SEO title<input name="seoTitle" /></label>
          <label>SEO description<input name="seoDescription" /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No guides yet" body="Create a career guide above." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.title}</strong>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="guide" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "articles" || section === "guest-posts") {
    const posts = await db.guestPost.findMany({ orderBy: { createdAt: "desc" } });
    const articles = await db.article.findMany({ orderBy: { createdAt: "desc" } });
    return (
      <Section title="Stories and submissions">
        <h2>Guest posts</h2>
        {posts.length === 0 ? (
          <EmptyState title="No guest submissions" body="Guest post pitches will appear here." />
        ) : (
          <div className="list">
            {posts.map((row) => (
              <article key={row.id} className="card">
                <strong>{row.title}</strong>
                <p>{row.companyName} | {titleCaseEnum(row.status)} | {row.sponsored ? (row.sponsoredPaidAt ? `Sponsored · paid ${formatDate(row.sponsoredPaidAt)}` : "Sponsored · UNPAID — do not publish") : "Editorial"}</p>
                <p>Contact: {row.contactName} | <a href={`mailto:${row.contactEmail}`}>{row.contactEmail}</a></p>
                {row.website ? <p>Website: <a href={row.website} target="_blank" rel="noreferrer">{row.website}</a></p> : null}
                <p>Requested date: {formatDate(row.requestedDate)}</p>
                {row.reviewNote ? <p>Review note: {row.reviewNote}</p> : null}
                <p>{row.content.slice(0, 240)}</p>
                <AdminActions id={row.id} entity="guest" statuses={row.sponsored && !row.sponsoredPaidAt ? ["SUBMITTED", "UNDER_REVIEW", "REJECTED"] : ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "PUBLISHED"]} />
              </article>
            ))}
          </div>
        )}
        <h2>Articles</h2>
        {articles.length === 0 ? (
          <EmptyState title="No articles" body="Published editorial articles will appear here." />
        ) : (
          <div className="zh-admin-lists">
            {articles.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.title}</strong>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                  {row.sponsored ? <span className="badge">Sponsored</span> : null}
                </div>
                <AdminActions id={row.id} entity="article" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "products") {
    const rows = await db.affiliateProduct.findMany({ orderBy: { name: "asc" } });
    return (
      <Section title="Affiliate products">
        <ApiForm action="/api/admin" submitLabel="Save product">
          <input type="hidden" name="action" value="product" />
          <label>Name<input name="name" required /></label>
          <label>Category<input name="category" required /></label>
          <label>Brand<input name="brand" /></label>
          <label>Price display<input name="priceDisplay" /></label>
          <label>Affiliate URL<input name="affiliateUrl" placeholder="Leave empty until you have a real link" /></label>
          <label>Description<textarea name="description" required /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No products yet" body="Add a trade tool or product above." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.name}</strong>
                  <span className="muted">{row.affiliateUrl ? "Link set" : "No link"}</span>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="product" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "clicks") {
    const rows = await db.affiliateClick.findMany({ include: { product: true }, orderBy: { createdAt: "desc" }, take: 100 });
    return (
      <Section title="Affiliate clicks">
        {rows.length === 0 ? (
          <EmptyState title="No clicks recorded" body="Outbound affiliate click events will appear here." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.product.name}</strong>
                  <span className="muted">{formatDate(row.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "ads") {
    const rows = await db.advertisement.findMany();
    return (
      <Section title="Ads">
        <ApiForm action="/api/admin" submitLabel="Add ad">
          <input type="hidden" name="action" value="ad" />
          <label>Name<input name="name" required /></label>
          <label>Placement<input name="placement" required /></label>
          <label>Target URL<input name="targetUrl" /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No ad placements" body="Add an ad placement above." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.name}</strong>
                  <span className="muted">{row.placement}</span>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="ad" statuses={contentStatuses} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "reports" || section === "moderation") {
    const reports = await db.report.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    const pending = await db.job.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true, title: true, description: true, externalCompanyName: true,
        source: true, sourceUrl: true, country: true, region: true, city: true,
        salaryMin: true, salaryMax: true, salaryCurrency: true, salaryType: true,
        employmentType: true, postedAt: true,
      },
    });
    return (
      <Section title="Moderation">
        <h2>Pending jobs</h2>
        {pending.length === 0 ? (
          <EmptyState title="No pending jobs" body="Submitted or imported vacancies awaiting review will appear here." />
        ) : (
          <div className="list">
            {pending.map((job) => (
              <article key={job.id} className="card" style={{ display: "grid", gap: 8 }}>
                <strong>{job.title}</strong>
                <p className="muted">
                  {job.externalCompanyName || "Employer not listed"} · {[job.city, job.region, job.country].filter(Boolean).join(", ")}
                  <br />
                  Source: {job.source || "Direct employer"} · Posted {formatDate(job.postedAt)} · {titleCaseEnum(job.employmentType)}
                </p>
                <p>Advertised pay: {salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</p>
                <p>{job.description.slice(0, 480)}{job.description.length > 480 ? "…" : ""}</p>
                {job.sourceUrl ? <p><a href={job.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">Review original listing</a></p> : null}
                <AdminActions id={job.id} entity="job" statuses={["ACTIVE", "REJECTED"]} />
              </article>
            ))}
          </div>
        )}
        <h2>Reports</h2>
        {reports.length === 0 ? (
          <EmptyState title="No reports submitted" body="Flagged listings and moderation reports will appear here." />
        ) : (
          <div className="list">
            {reports.map((row) => (
              <article key={row.id} className="card">
                <strong>{row.reason}</strong>
                <p className="muted">{row.targetType} {row.targetId} · {titleCaseEnum(row.status)}</p>
                <p>{row.details}</p>
                <AdminActions id={row.id} entity="report" statuses={["REVIEWING", "RESOLVED", "DISMISSED"]} />
              </article>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "payments") {
    const rows = await db.payment.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } });
    return (
      <Section title="Payments">
        {rows.length === 0 ? (
          <EmptyState title="No payments yet" body="Employer checkout transactions will appear here." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.user.email}</strong>
                  <span className="muted">{money(row.amountCents, row.currency)}</span>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
                <AdminActions id={row.id} entity="payment" statuses={["SUCCEEDED", "FAILED", "CANCELED"]} />
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "subscriptions") {
    const rows = await db.subscription.findMany({ include: { user: true } });
    return (
      <Section title="Subscriptions">
        {rows.length === 0 ? (
          <EmptyState title="No subscriptions" body="Stripe subscription sync is ready for a configured webhook." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.user.email}</strong>
                  <span className="muted">{row.plan}</span>
                  <span className="badge">{titleCaseEnum(row.status)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "notifications") {
    const rows = await db.notification.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { user: true } });
    return (
      <Section title="Notifications">
        <ApiForm action="/api/admin" submitLabel="Send notice">
          <input type="hidden" name="action" value="notify" />
          <label>User email<input name="email" required /></label>
          <label>Title<input name="title" required /></label>
          <label>Body<textarea name="body" required /></label>
        </ApiForm>
        {rows.length === 0 ? (
          <EmptyState title="No sent notices" body="Recent notifications sent to users will appear here." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.user.email}</strong>
                  <span className="muted">{row.title}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  if (section === "seo") {
    const setting = await db.siteSetting.findUnique({ where: { key: "seo" } });
    return (
      <Section title="SEO">
        <div className="card">
          <p className="muted">Technical files: /robots.txt and /sitemap.xml. Job and article schema is omitted for sample records.</p>
          <ApiForm action="/api/admin" submitLabel="Save SEO defaults">
            <input type="hidden" name="action" value="setting" />
            <input type="hidden" name="key" value="seo" />
            <label>
              Default description
              <textarea
                name="description"
                defaultValue={typeof setting?.value === "object" && setting.value && "description" in setting.value ? String(setting.value.description) : ""}
              />
            </label>
          </ApiForm>
        </div>
      </Section>
    );
  }

  if (section === "settings") {
    const pricing = await getJobPricing();
    return (
      <Section title="Site settings">
        <div className="card">
          <ApiForm action="/api/admin" submitLabel="Save pricing">
            <input type="hidden" name="action" value="pricing" />
            <label>Currency<input name="currency" defaultValue={pricing.currency} /></label>
            <label>Company listing cents<input name="COMPANY" type="number" min="1" defaultValue={pricing.COMPANY} /></label>
            <label>Featured cents<input name="FEATURED" type="number" defaultValue={pricing.FEATURED} /></label>
            <label>Premium cents<input name="PREMIUM" type="number" defaultValue={pricing.PREMIUM} /></label>
          </ApiForm>
          <p className="muted" style={{ marginTop: 12 }}>Company listing is paid once. Standard job posts are free after company activation. Featured and Premium are optional one-time job promotions. Do not put secret keys in these fields.</p>
        </div>
      </Section>
    );
  }

  if (section === "audit") {
    const rows = await db.auditLog.findMany({ include: { actor: true }, orderBy: { createdAt: "desc" }, take: 100 });
    return (
      <Section title="Audit log">
        {rows.length === 0 ? (
          <EmptyState title="No audit events" body="Administrative actions and status changes will be logged here." />
        ) : (
          <div className="zh-admin-lists">
            {rows.map((row) => (
              <div key={row.id} className="zh-admin-row">
                <div className="zh-admin-row-main">
                  <strong>{row.actor?.email || "system"}</strong>
                  <span className="muted">
                    {formatDate(row.createdAt)} · {row.action} · {row.entity} {row.entityId || ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    );
  }

  notFound();
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="zh-admin-section">
      <h1 className="page-title">{title}</h1>
      {children}
    </div>
  );
}
