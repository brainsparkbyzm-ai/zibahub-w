import Link from "next/link";
import { db } from "@/lib/db";
import { ApiForm } from "@/components/forms/ApiForm";
import { buildEmployerOutreachDraft } from "@/services/employer-crm";
import { countries } from "@/config/geo";

export default async function EmployerLeadsPage() {
  const leads = await db.employerLead.findMany({ orderBy: [{ optOut: "asc" }, { updatedAt: "desc" }], take: 100 });
  const active = leads.filter((lead) => !lead.optOut);
  const statuses = [...new Set(leads.map((lead) => lead.status))].sort();

  return (
    <div>
      <h1 className="page-title">Employer acquisition CRM</h1>
      <p>Track publicly verified companies and relevant hiring evidence. Outreach drafts are for human review only; ZibaHub does not automatically send prospect emails.</p>
      <div className="grid-3">
        <article className="metric card"><b>{leads.length}</b>Prospects in pipeline</article>
        <article className="metric card"><b>{active.length}</b>Not suppressed</article>
        <article className="metric card"><b>{leads.filter((lead) => lead.status === "PAID").length}</b>Paid employers</article>
      </div>

      <section className="card" style={{ marginTop: 18, display: "grid", gap: 12 }}>
        <h2>Add a verified prospect</h2>
        <p className="muted">Only add a company after manually checking its website and a public, current hiring page. Use public business contact details only.</p>
        <ApiForm action="/api/admin/employer-leads" submitLabel="Save qualified employer lead">
          <label>Company name<input name="companyName" required maxLength={160} /></label>
          <label>Country<select name="country" required defaultValue="United States">{countries.map((country) => <option key={country}>{country}</option>)}</select></label>
          <label>Company website<input name="website" type="url" required placeholder="https://company.example" /></label>
          <label>Trade focus<input name="tradeFocus" required maxLength={120} placeholder="Electrician, HVAC, welding…" /></label>
          <label>Public business contact email<input name="publicContact" type="email" maxLength={254} placeholder="Optional — role inbox preferred" /></label>
          <label>Source URL<input name="sourceUrl" type="url" required placeholder="https://company.example/about" /></label>
          <label>Current hiring evidence URL<input name="hiringEvidenceUrl" type="url" required placeholder="https://company.example/careers/vacancy" /></label>
          <label>Research notes<textarea name="notes" rows={3} maxLength={2000} /></label>
        </ApiForm>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Pipeline</h2>
        <p className="muted">Stages: {statuses.join(" · ") || "No leads yet"}</p>
        {leads.length === 0 ? <p>No qualified prospects have been added yet.</p> : (
          <div className="list">
            {leads.map((lead) => {
              const draft = buildEmployerOutreachDraft(lead);
              return (
                <article key={lead.id} className="card" style={{ display: "grid", gap: 8 }}>
                  <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                    <strong>{lead.companyName}</strong>
                    <span className="badge">{lead.optOut ? "SUPPRESSED" : lead.status}</span>
                  </div>
                  <p className="muted">{lead.country} · {lead.tradeFocus} · checked {lead.sourceCheckedAt.toLocaleDateString("en-US")}</p>
                  <p><Link href={lead.website} target="_blank" rel="noreferrer">Company website</Link> · <Link href={lead.hiringEvidenceUrl} target="_blank" rel="noreferrer">Hiring evidence</Link></p>
                  {draft ? (
                    <details>
                      <summary>Review outreach draft</summary>
                      <p><strong>Subject:</strong> {draft.subject}</p>
                      <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{draft.body}</pre>
                      {draft.to ? (
                        <Link className="btn btn-ghost" href={`mailto:${draft.to}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`}>Open in email client</Link>
                      ) : <p className="muted">No public business email supplied. Research the correct company contact before sending.</p>}
                      <p className="muted">After manually sending, update the pipeline and honour any opt-out immediately.</p>
                    </details>
                  ) : <p className="notice">Outreach is suppressed for this company.</p>}
                  {lead.notes ? <p>{lead.notes}</p> : null}
                  {lead.nextActionAt ? <p className="muted">Next action: {lead.nextActionAt.toLocaleDateString("en-US")}</p> : null}
                  <ApiForm action={`/api/admin/employer-leads/${lead.id}`} method="PATCH" submitLabel={lead.optOut ? "Re-activate lead" : "Update pipeline"}>
                      <label>Stage<select name="status" defaultValue={lead.optOut ? "RESEARCHED" : lead.status}>
                        {["RESEARCHED","QUALIFIED","DRAFT_READY","CONTACTED","REPLIED","DEMO","TRIAL","PAID","RENEWAL","LOST","SUPPRESSED"].map((status) => <option key={status}>{status}</option>)}
                      </select></label>
                      <label>Next action date<input name="nextActionAt" type="datetime-local" defaultValue={lead.nextActionAt ? new Date(lead.nextActionAt.getTime() - lead.nextActionAt.getTimezoneOffset() * 60000).toISOString().slice(0,16) : ""} /></label>
                      <label>Notes<textarea name="notes" rows={2} defaultValue={lead.notes || ""} /></label>
                      <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input name="contacted" type="checkbox" value="true" /> Mark contacted now</label>
                      {!lead.optOut ? <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input name="optOut" type="checkbox" value="true" /> Suppress future outreach (opt-out)</label> : <p className="muted">Suppressed on {lead.suppressedAt?.toLocaleDateString("en-US") || "recorded date"}. Change the stage and save to re-activate only after a valid request.</p>}
                  </ApiForm>
                  <p className="muted">Lead ID: {lead.id}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
