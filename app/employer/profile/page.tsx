import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { ApiForm } from "@/components/forms/ApiForm";
import { EmployerDocuments } from "@/components/workspaces/EmployerDocuments";
import { employerMarketCountries } from "@/lib/employer-pricing";

export default async function CompanyProfilePage() {
  const user = await getCurrentUser();
  const company = user ? await db.company.findUnique({ where: { ownerId: user.id } }) : null;
  const documents = company ? await db.employerDocument.findMany({ where: { companyId: company.id, jobId: null }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, category: true, originalName: true, sizeBytes: true, createdAt: true } }) : [];
  return (
    <div>
      <h1 className="page-title">Company profile</h1>
      <ApiForm action="/api/employer/company" submitLabel="Save company">
        <label>Name<input name="name" required defaultValue={company?.name || ""} /></label>
        <label>Website<input name="website" defaultValue={company?.website || ""} /></label>
        <label>Description<textarea name="description" defaultValue={company?.description || ""} /></label>
        <label>Hiring market<select name="country" required defaultValue={company?.country || "United States"}>{employerMarketCountries.map((country) => <option key={country}>{country}</option>)}</select></label>
        <label>Region<input name="region" defaultValue={company?.region || ""} /></label>
        <label>City<input name="city" defaultValue={company?.city || ""} /></label>
        <label>Size<input name="size" defaultValue={company?.size || ""} /></label>
        <label>Logo URL<input name="logoUrl" defaultValue={company?.logoUrl || ""} placeholder="https://… image under 2 MB, https only" /></label>
      </ApiForm>
      {company ? <EmployerDocuments documents={documents} /> : <p>Save your company profile first, then upload certificates, licences, insurance and registration documents. Company listing activation is handled by secure payment confirmation.</p>}
      <p>After email verification, pay the company listing fee under <a href="/employer/billing">Billing</a> to publish your company and all pending jobs automatically.</p>
    </div>
  );
}
