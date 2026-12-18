"use client";

import { useState } from "react";

type ExternalJob = {
  id: string;
  title: string;
  source: string;
  externalCompanyName: string | null;
  country: string;
  city: string | null;
  region: string | null;
  status: string;
  expiresAt: string | null;
  syndicationConsent: {
    approvedBy: string | null;
    rightsReference: string | null;
    createdAt: string;
  } | null;
};

export function JobFeedSyndication({ initialJobs }: { initialJobs: ExternalJob[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [references, setReferences] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setPermission(jobId: string, enabled: boolean) {
    if (busyId) return;
    setBusyId(jobId);
    setMessages((current) => ({ ...current, [jobId]: "" }));
    setErrors((current) => ({ ...current, [jobId]: "" }));
    try {
      const response = await fetch("/api/admin/job-syndication", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jobId,
          enabled,
          rightsReference: references[jobId] || "",
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Could not update the redistribution approval.");
      }
      setJobs((current) => current.map((job) => job.id === jobId
        ? {
            ...job,
            syndicationConsent: enabled
              ? {
                  approvedBy: "Current administrator",
                  rightsReference: references[jobId].trim(),
                  createdAt: new Date().toISOString(),
                }
              : null,
          }
        : job
      ));
      setMessages((current) => ({
        ...current,
        [jobId]: enabled ? "Approved for partner redistribution." : "Partner redistribution revoked.",
      }));
    } catch (cause) {
      setErrors((current) => ({
        ...current,
        [jobId]: cause instanceof Error ? cause.message : "Could not update the redistribution approval.",
      }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card" style={{ display: "grid", gap: 14 }}>
      <div>
        <h2>External job redistribution rights</h2>
        <p>External listings stay excluded from partner exports until an administrator records the written licence or permission reference. Employer opt-in jobs are managed by the employer.</p>
      </div>
      {jobs.length === 0 ? <p>No external job listings are available for rights review.</p> : jobs.map((job) => {
        const enabled = Boolean(job.syndicationConsent);
        const location = [job.city, job.region, job.country].filter(Boolean).join(", ");
        const busy = busyId === job.id;
        return (
          <article key={job.id} style={{ display: "grid", gap: 8, padding: 14, border: "1px solid rgba(17,17,17,.2)", borderRadius: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
              <strong>{job.title}</strong>
              <span className="chip">{enabled ? "Approved for redistribution" : "Not approved"}</span>
            </div>
            <p style={{ margin: 0 }}>{job.externalCompanyName || "Employer not listed"} · {job.source} · {location || "Location unavailable"} · {job.status}</p>
            {enabled ? (
              <p style={{ margin: 0 }}>Rights evidence: <strong>{job.syndicationConsent?.rightsReference || "Reference not recorded"}</strong></p>
            ) : (
              <label>
                Written licence / permission reference
                <input
                  value={references[job.id] || ""}
                  minLength={3}
                  maxLength={240}
                  onChange={(event) => setReferences((current) => ({ ...current, [job.id]: event.target.value }))}
                  placeholder="Agreement ID, licence or signed permission reference"
                />
              </label>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {enabled ? (
                <button className="btn btn-ghost" type="button" disabled={busy || busyId !== null} onClick={() => setPermission(job.id, false)}>
                  {busy ? "Saving…" : "Revoke redistribution"}
                </button>
              ) : (
                <button className="btn btn-amber" type="button" disabled={busy || busyId !== null || (references[job.id] || "").trim().length < 3 || job.status !== "ACTIVE"} onClick={() => setPermission(job.id, true)}>
                  {busy ? "Saving…" : "Approve redistribution"}
                </button>
              )}
            </div>
            {messages[job.id] ? <p role="status" style={{ margin: 0 }}>{messages[job.id]}</p> : null}
            {errors[job.id] ? <p className="error-box" role="alert" style={{ margin: 0 }}>{errors[job.id]}</p> : null}
          </article>
        );
      })}
    </section>
  );
}
