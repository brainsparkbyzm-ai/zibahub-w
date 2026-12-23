import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { ApiForm } from "@/components/forms/ApiForm";
import { EmployerDocuments } from "@/components/workspaces/EmployerDocuments";
import { CompanyListingPaymentDialog } from "@/components/workspaces/CompanyListingPaymentDialog";
import { employerMarketCountries, getEmployerMarketPricing, isSupportedEmployerMarket } from "@/lib/employer-pricing";
import { paymentsConfigured } from "@/lib/payments";
import { money } from "@/lib/format";

export default async function CompanyProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const checkout = Array.isArray(params.checkout) ? params.checkout[0] : params.checkout;
  const payment = Array.isArray(params.payment) ? params.payment[0] : params.payment;
  const user = await getCurrentUser();
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id } }) : null;
  const documents = company ? await db.employerDocument.findMany({ where: { companyId: company.id, jobId: null }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, category: true, originalName: true, sizeBytes: true, createdAt: true } }) : [];
  const supportedMarket = Boolean(company && isSupportedEmployerMarket(company.country));
  const pricing = supportedMarket ? getEmployerMarketPricing(company?.country) : null;

  return (
    <div>
      <h1 className="page-title">Company profile</h1>
      {payment === "success" ? (
        <div className="notice" role="status" style={{ marginBottom: 16 }}>
          Payment submitted. Your company listing will activate when Stripe confirms the payment.
        </div>
      ) : payment === "cancelled" ? (
        <div className="notice" role="status" style={{ marginBottom: 16 }}>
          Checkout was cancelled. No completed payment was recorded; you can reopen the direct payment window below.
        </div>
      ) : null}

      {company?.status === "PENDING" && !pricing ? (
        <section className="card" aria-labelledby="company-market-heading">
          <p className="kicker">Continue to payment</p>
          <h2 id="company-market-heading">Choose your hiring market</h2>
          <p className="muted">Select where your company hires so ZibaHub can show the correct one-time listing fee and open secure checkout.</p>
          <ApiForm action="/api/employer/company" submitLabel="Continue to secure payment">
            <input type="hidden" name="name" value={company.name} />
            <input type="hidden" name="website" value={company.website || ""} />
            <input type="hidden" name="description" value={company.description || ""} />
            <input type="hidden" name="region" value={company.region || ""} />
            <input type="hidden" name="city" value={company.city || ""} />
            <input type="hidden" name="size" value={company.size || ""} />
            <input type="hidden" name="logoUrl" value={company.logoUrl || ""} />
            <label>
              Hiring country
              <select name="country" required defaultValue="">
                <option value="">Choose a hiring market</option>
                {employerMarketCountries.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </label>
          </ApiForm>
        </section>
      ) : (
      <ApiForm action="/api/employer/company" submitLabel="Save company profile">
        <label>Name<input name="name" required defaultValue={company?.name || ""} /></label>
        <label>Website<input name="website" defaultValue={company?.website || ""} /></label>
        <label>Description<textarea name="description" defaultValue={company?.description || ""} /></label>
        <label>Hiring market<select name="country" required defaultValue={company?.country || "United States"}>{employerMarketCountries.map((country) => <option key={country}>{country}</option>)}</select></label>
        <label>Region<input name="region" defaultValue={company?.region || ""} /></label>
        <label>City<input name="city" defaultValue={company?.city || ""} /></label>
        <label>Size<input name="size" defaultValue={company?.size || ""} /></label>
        <label>Logo URL<input name="logoUrl" defaultValue={company?.logoUrl || ""} placeholder="https://… image under 2 MB, https only" /></label>
      </ApiForm>
      )}

      {company && !(company.status === "PENDING" && !pricing) ? (
        <section className="card zh-company-listing-checkout" aria-labelledby="company-listing-heading">
          <div>
            <p className="kicker">Company listing</p>
            <h2 id="company-listing-heading">{company.name}</h2>
            <p className="muted">Listing status: <strong>{company.status.replaceAll("_", " ")}</strong></p>
          </div>
          {company.status === "PUBLISHED" ? (
            <p>Your company page is live. Standard company job posts are included.</p>
          ) : company.status === "PENDING" && pricing ? (
            <>
              <p>Activate your public company page with one secure, one-time payment for {company.country}. No monthly billing.</p>
              <div className="zh-company-listing-price">
                <span>One-time company listing fee</span>
                <strong>{money(pricing.COMPANY, pricing.currency)}</strong>
              </div>
              <CompanyListingPaymentDialog
                amountLabel={money(pricing.COMPANY, pricing.currency)}
                country={company.country || pricing.country}
                emailVerified={Boolean(user?.emailVerifiedAt)}
                paymentsReady={paymentsConfigured()}
                initialOpen={checkout === "company-listing" || payment === "cancelled"}
                autoCheckout={checkout === "company-listing"}
              />
            </>
          ) : company.status === "PENDING" ? (
            <p>Choose a supported hiring market and save your profile to unlock the direct payment window.</p>
          ) : (
            <p>This company listing is not eligible for payment activation. Contact ZibaHub support for help.</p>
          )}
        </section>
      ) : null}

      {company ? (
        <EmployerDocuments documents={documents} />
      ) : (
        <p>Save your company profile first, then upload certificates, licences, insurance and registration documents. After you save a supported hiring market, the direct company listing payment window opens automatically.</p>
      )}
    </div>
  );
}
