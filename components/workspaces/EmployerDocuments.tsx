"use client";

import { useState, type FormEvent } from "react";

type DocumentItem = {
  id: string;
  title: string;
  category: string;
  originalName: string;
  sizeBytes: number;
  createdAt: Date | string;
};

export function EmployerDocuments({ documents, jobId }: { documents: DocumentItem[]; jobId?: string }) {
  const [items, setItems] = useState(documents);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formElement = event.currentTarget;
    setPending(true);
    setMessage("");
    setError("");
    try {
      const form = new FormData(formElement);
      if (jobId) form.set("jobId", jobId);
      const response = await fetch("/api/employer/documents", { method: "POST", body: form });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok || !payload.document) {
        setError(payload?.error?.message || "Upload failed. Please try again.");
        return;
      }
      setItems((current) => [payload.document as DocumentItem, ...current]);
      formElement.reset();
      setMessage("Document uploaded securely. Only your company and ZibaHub administrators can access it.");
    } catch {
      setError("Could not reach ZibaHub. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card" style={{ display: "grid", gap: 12, marginTop: 20 }}>
      <h2>{jobId ? "Job certificates & attachments" : "Company certificates & documents"}</h2>
      <p>Private uploads: PDF, JPG, PNG or WebP, up to 3.5 MB each. Documents are not public on your company page.</p>
      <form onSubmit={upload} style={{ display: "grid", gap: 10 }}>
        <label>Document name<input name="title" required minLength={2} maxLength={100} placeholder="e.g. Electrical contractor licence" /></label>
        <label>Document type<select name="category" defaultValue="CERTIFICATE"><option value="CERTIFICATE">Certificate</option><option value="LICENSE">Licence / ticket</option><option value="INSURANCE">Insurance</option><option value="BUSINESS_REGISTRATION">Company registration</option><option value="SAFETY">Safety document</option><option value="OTHER">Other</option></select></label>
        <label>Choose file<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" required /></label>
        <button className="btn btn-amber" type="submit" disabled={pending}>{pending ? "Uploading…" : "Upload document"}</button>
      </form>
      {error ? <p className="error-box" role="alert">{error}</p> : null}
      {message ? <p className="notice" role="status">{message}</p> : null}
      <div style={{ display: "grid", gap: 8 }}>
        {items.length === 0 ? <p>No documents uploaded yet.</p> : items.map((item) => (
          <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", borderTop: "1px solid var(--zh-line, #ddd)", paddingTop: 8 }}>
            <span><strong>{item.title}</strong><br /><small>{item.category.replaceAll("_", " ")} · {item.originalName} · {(item.sizeBytes / 1024).toFixed(0)} KB</small></span>
            <a href={`/api/employer/documents/${item.id}`}>Download privately</a>
          </div>
        ))}
      </div>
    </section>
  );
}
