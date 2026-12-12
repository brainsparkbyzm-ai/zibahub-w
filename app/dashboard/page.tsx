import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard");
  const [saved, applications, alerts, unread] = await Promise.all([
    db.savedJob.count({ where: { userId: user.id } }),
    db.application.count({ where: { userId: user.id } }),
    db.jobAlert.count({ where: { userId: user.id, active: true } }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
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
        <div className="zh-dashboard-panels">
          <article className="zh-dashboard-panel">
            <h2>Continue your career journey</h2>
            <p>Keep your profile current, save relevant roles and check the status of applications you have submitted.</p>
            <div className="zh-dashboard-actions">
              <Link href="/dashboard/profile">Update profile</Link>
              <Link href="/jobs">Find a job</Link>
              <Link href="/dashboard/applications">View applications</Link>
            </div>
          </article>
          <article className="zh-dashboard-panel zh-dashboard-account">
            <h2>Account details</h2>
            <p><strong>Name</strong><span>{user.name}</span></p>
            <p><strong>Email</strong><span>{user.email}</span></p>
            <p><strong>Verification</strong><span>{user.emailVerifiedAt ? "Verified" : "Pending"}</span></p>
            <Link href="/dashboard/settings">Account settings →</Link>
          </article>
        </div>
      </section>
    </div>
  );
}
