import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { EmptyState } from "@/components/ui/States";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard/notifications");
  const rows = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div>
      <div className="jobs-results-heading" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Notifications</h1>
          <p className="muted">Updates from applications, alerts, and moderation notices.</p>
        </div>
        {rows.length > 0 ? <form action="/api/notifications/read" method="post"><button className="btn-line" type="submit">Mark all read</button></form> : null}
      </div>
      {rows.length === 0 ? <EmptyState title="No notifications" body="Applications, alerts, and admin messages show up here." /> : (
        <div className="list" style={{ marginTop: 16 }}>
          {rows.map((row) => (
            <article key={row.id} className="card">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <strong>{row.title}</strong>
                <span className="badge">{row.readAt ? "Read" : "Unread"}</span>
              </div>
              <p>{row.body}</p>
              <p className="meta">
                <span>{formatDate(row.createdAt)}</span>
                {row.href ? <Link href={row.href}>Open</Link> : null}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
