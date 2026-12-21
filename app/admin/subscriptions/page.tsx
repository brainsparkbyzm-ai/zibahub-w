import { db } from "@/lib/db";
import { money, titleCaseEnum } from "@/lib/format";

export default async function AdminSubscriptionsPage() {
  const subscriptions = await db.subscription.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { name: true, email: true, company: { select: { name: true, country: true } } } } },
  });
  const active = subscriptions.filter((item) => ["active", "trialing"].includes(item.status) && item.currentPeriodEnd && item.currentPeriodEnd > new Date());
  const recruiter = subscriptions.filter((item) => item.plan === "RECRUITER_MONTHLY");
  const totalsByCurrency = await db.payment.groupBy({
    by: ["currency"],
    where: { status: "SUCCEEDED" },
    _sum: { amountCents: true },
    _count: { id: true },
  });

  return (
    <div>
      <h1 className="page-title">Subscriptions &amp; revenue</h1>
      <p>Subscription status is synchronized from Stripe webhooks. Only verified successful one-off payments are included in the payment totals below.</p>
      <div className="grid-3">
        <article className="metric card"><b>{active.length}</b>Active memberships</article>
        <article className="metric card"><b>{recruiter.length}</b>Recruiter memberships recorded</article>
        <article className="metric card"><b>{subscriptions.length - active.length}</b>Inactive or incomplete</article>
      </div>

      <h2 style={{ marginTop: 24 }}>Succeeded one-off payments</h2>
      <div className="list">
        {totalsByCurrency.length === 0 ? <p>No successful payments recorded.</p> : totalsByCurrency.map((total) => (
          <article key={total.currency} className="card">
            <strong>{money(total._sum.amountCents || 0, total.currency)}</strong>
            <span className="muted"> · {total._count.id} successful payments · {total.currency}</span>
          </article>
        ))}
      </div>

      <h2 style={{ marginTop: 24 }}>Subscription records</h2>
      {subscriptions.length === 0 ? <p>No subscription records yet.</p> : (
        <div className="list">
          {subscriptions.map((item) => (
            <article key={item.id} className="card" style={{ display: "grid", gap: 6 }}>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <strong>{item.user.company?.name || item.user.name}</strong>
                <span className="badge">{titleCaseEnum(item.status)}</span>
              </div>
              <p className="muted">{item.user.email} · {item.user.company?.country || "Country not set"} · {item.plan}</p>
              <p>{item.usedFeaturedPosts} / {item.includedFeaturedPosts} Featured credits used this period</p>
              {item.currentPeriodEnd ? <p className="muted">Period ends {item.currentPeriodEnd.toLocaleDateString("en-US")}</p> : null}
              <p className="muted">Created {item.createdAt.toLocaleDateString("en-US")}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
