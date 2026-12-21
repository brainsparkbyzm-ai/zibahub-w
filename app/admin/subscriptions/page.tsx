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
  const totalsByProduct = await db.payment.groupBy({
    by: ["currency", "purpose"],
    where: { status: "SUCCEEDED" },
    _sum: { amountCents: true },
    _count: { id: true },
  });
  const mrrTotals = new Map<string, number>();
  for (const subscription of active.filter((item) => item.plan === "RECRUITER_MONTHLY")) {
    if (subscription.amountCents == null || !subscription.currency) continue;
    mrrTotals.set(subscription.currency, (mrrTotals.get(subscription.currency) || 0) + subscription.amountCents);
  }
  const activeWithoutPriceSnapshot = active.filter((item) => item.plan === "RECRUITER_MONTHLY" && (item.amountCents == null || !item.currency)).length;

  return (
    <div>
      <h1 className="page-title">Subscriptions &amp; revenue</h1>
      <p>Subscription status is synchronized from Stripe webhooks. Only verified successful one-off payments are included in the payment totals below.</p>
      <div className="grid-3">
        <article className="metric card"><b>{active.length}</b>Active memberships</article>
        <article className="metric card"><b>{recruiter.length}</b>Recruiter memberships recorded</article>
        <article className="metric card"><b>{subscriptions.length - active.length}</b>Inactive or incomplete</article>
      </div>

      <h2 style={{ marginTop: 24 }}>Active monthly recruiter run-rate</h2>
      <p className="muted">Indicative subscription MRR based on current local plan prices, excluding failed or inactive subscriptions and before tax/refunds.</p>
      <div className="list">
        {mrrTotals.size === 0 ? <p>No active paid recruiter memberships with a confirmed price snapshot.</p> : [...mrrTotals.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([currency, amount]) => (
          <article key={currency} className="card">
            <strong>{money(amount, currency)} / month</strong>
            <span className="muted"> · Active recruiter membership run-rate · {currency}</span>
          </article>
        ))}
      </div>
      {activeWithoutPriceSnapshot > 0 ? <p className="notice">{activeWithoutPriceSnapshot} active legacy subscription(s) do not have a saved price snapshot and are excluded from the run-rate total.</p> : null}

      <h2 style={{ marginTop: 24 }}>Successful payments by product and currency</h2>
      <div className="list">
        {totalsByProduct.length === 0 ? <p>No successful payments recorded.</p> : totalsByProduct.map((total) => (
          <article key={`${total.currency}-${total.purpose}`} className="card">
            <strong>{money(total._sum.amountCents || 0, total.currency)}</strong>
            <span className="muted"> · {titleCaseEnum(total.purpose)} · {total._count.id} payments · {total.currency}</span>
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
