import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { salaryRange, formatDate, titleCaseEnum } from "@/lib/format";
import { EmptyState } from "@/components/ui/States";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard");

  const [saved, applications, alerts, unread, recentApplications, recommendations] = await Promise.all([
    db.savedJob.count({ where: { userId: user.id } }),
    db.application.count({ where: { userId: user.id } }),
    db.jobAlert.count({ where: { userId: user.id, active: true } }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.application.findMany({
      where: { userId: user.id },
      include: { job: { include: { company: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.job.findMany({
      where: {
        status: "ACTIVE",
        isSeed: false,
        tradeId: user.tradeId || undefined,
        country: user.country || undefined,
        NOT: { applications: { some: { userId: user.id } } },
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          { OR: [{ companyId: null }, { company: { status: "PUBLISHED", isSeed: false } }] },
        ],
      },
      include: { company: true, trade: true },
      orderBy: [{ tier: "desc" }, { postedAt: "desc" }],
      take: 3,
    }),
  ]);

  return (
    <div className="zh-dashboard-page">
      <aside className="zh-dashboard-sidebar">
        <Link href="/dashboard" className="active">⌂ <span>Dashboard</span></Link>
        <Link href="/dashboard/profile">◉ <span>Profile</span></Link>
        <Link href="/jobs/saved">♡ <span>Saved Jobs</span><b>{saved}</b></Link>
        <Link href="/dashboard/applications">▤ <span>Applications</span><b>{applications}</b></Link>
        <Link href="/dashboard/alerts">♧ <span>Job Alerts</span><b>{alerts}</b></Link>
        <Link href="/dashboard/notifications">♢ <span>Notifications</span><b>{unread}</b></Link>
        <Link href="/dashboard/settings">⚙ <span>Settings</span></Link>
      </aside>

      <section className="zh-dashboard-main">
        <header className="zh-dashboard-welcome">
          <div><span className="zh-guide-label">Candidate workspace</span><h1>Welcome back, {user.name.split(" ")[0]}!</h1><p>Your job search and career activity, all in one place.</p></div>
          <Link className="btn btn-amber" href="/jobs">Explore jobs</Link>
        </header>
        {!user.emailVerifiedAt ? <div className="notice">Your email is not verified. Applications stay blocked until it is. <Link href="/verify-email">Verify email</Link></div> : null}

        <div className="zh-dashboard-stats">
          <Link href="/jobs/saved"><small>Saved Jobs</small><strong>{saved}</strong><span>View saved opportunities →</span></Link>
          <Link href="/dashboard/applications"><small>Applications</small><strong>{applications}</strong><span>Track your applications →</span></Link>
          <Link href="/dashboard/alerts"><small>Active Job Alerts</small><strong>{alerts}</strong><span>Manage your alerts →</span></Link>
          <Link href="/dashboard/notifications"><small>Unread Notifications</small><strong>{unread}</strong><span>Review updates →</span></Link>
        </div>

        <section className="zh-dashboard-panel zh-dashboard-applications">
          <div className="zh-dashboard-section-heading"><h2>Recent Applications</h2><Link href="/dashboard/applications">View all →</Link></div>
          {recentApplications.length ? (
            <div className="zh-dashboard-table-wrap">
              <table>
                <thead><tr><th>Job Title</th><th>Company</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>{recentApplications.map((application) => (
                  <tr key={application.id}>
                    <td><Link href={`/jobs/${application.job.slug}`}>{application.job.title}</Link></td>
                    <td>{application.job.externalCompanyName || application.job.company?.name || "Employer"}</td>
                    <td>{formatDate(application.createdAt)}</td>
                    <td><span className={`zh-application-status status-${application.status.toLowerCase()}`}>{titleCaseEnum(application.status)}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <EmptyState title="No applications yet" body="When you apply for a published job, its progress will appear here." href="/jobs" action="Find a job" />}
        </section>

        <section className="zh-dashboard-recommendations">
          <div className="zh-dashboard-section-heading"><h2>Recommended Jobs</h2><Link href="/jobs">Browse all jobs →</Link></div>
          {recommendations.length ? (
            <div className="zh-dashboard-recommendation-grid">
              {recommendations.map((job) => (
                <article key={job.id}>
                  <span className="zh-guide-label">{job.trade?.name || "Skilled trade"}</span>
                  <h3><Link href={`/jobs/${job.slug}`}>{job.title}</Link></h3>
                  <p>{job.externalCompanyName || job.company?.name || "Employer"}</p>
                  <small>{[job.city, job.region, job.country].filter(Boolean).join(", ")}</small>
                  <strong>{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong>
                  <Link className="btn btn-amber" href={`/jobs/${job.slug}`}>View Job</Link>
                </article>
              ))}
            </div>
          ) : <EmptyState title="No matching recommendations right now" body="Update your trade and country in your profile to improve job suggestions." href="/dashboard/profile" action="Update profile" />}
        </section>
      </section>
    </div>
  );
}
