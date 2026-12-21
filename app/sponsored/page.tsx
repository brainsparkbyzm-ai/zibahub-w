import { ApiForm } from "@/components/forms/ApiForm";
import { guideCategories } from "@/config/navigation";
import { pageMeta } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { paymentsConfigured } from "@/lib/payments";
import { getEmployerMarketPricing } from "@/lib/employer-pricing";
import { money } from "@/lib/format";

export const metadata = pageMeta({ title: "Submit a Skilled Trades Guest Post",
  description: "Submit an original skilled-trades, careers or employer story for editorial review.",
  path: "/sponsored",
});

export default async function SponsoredPage() {
  const user = await getCurrentUser();
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id } }) : null;
  const canBuySponsored = Boolean(
    user &&
    (user.role === "EMPLOYER" || user.role === "ADMIN") &&
    user.emailVerifiedAt &&
    company?.status === "PUBLISHED" &&
    paymentsConfigured()
  );
  const pricing = getEmployerMarketPricing(company?.country);

  return (
    <div className="shell page">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">Guest posts and sponsored content</p>
          <h1 className="page-title">Write for ZibaHub</h1>
          <p className="jobs-intro">Share an original, useful story for skilled-trades professionals, apprentices or employers. Every submission is reviewed before publication; sending this form does not guarantee acceptance.</p>
          <p className="jobs-intro">Editorial guest posts are free to submit. Paid sponsored articles cost {money(pricing.SPONSORED_PLACEMENT, pricing.currency)} for the initial placement and are clearly labelled when published. Payment never bypasses editorial review and does not guarantee acceptance.</p>
          {!canBuySponsored ? <p className="notice">Paid sponsored submissions require a verified employer account, a published company profile and active Stripe checkout. You can still submit a free editorial guest post.</p> : null}
        </div>
      </header>
      <ApiForm action="/api/guest-posts" submitLabel="Submit for editorial review">
        <label>Company or organisation<input name="companyName" required maxLength={120} /></label>
        <label>Contact name<input name="contactName" required maxLength={80} /></label>
        <label>Contact email<input name="contactEmail" type="email" required /></label>
        <label>Article title<input name="title" required minLength={6} maxLength={160} /></label>
        <label>Category<select name="category" required>{guideCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Website (optional)<input name="website" type="url" placeholder="https://" /></label>
        <label>Preferred publication date (optional)<input name="requestedDate" type="date" /></label>
        <label>Submission type<select name="sponsored" defaultValue="false"><option value="false">Editorial guest post — free submission</option>{canBuySponsored ? <option value="true">Sponsored article — pay {money(pricing.SPONSORED_PLACEMENT, pricing.currency)}</option> : null}</select></label>
        <label>Full article<textarea name="content" required minLength={80} maxLength={20000} rows={12} placeholder="Submit original content relevant to skilled trades, training, hiring or career development." /></label>
      </ApiForm>
    </div>
  );
}
