"use client";

import { useState, type FormEvent } from "react";

export function ResumeUpload({ fileName }: { fileName: string | null }) {
  const [currentFile, setCurrentFile] = useState(fileName);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a PDF resume first.");
      return;
    }
    setPending(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/profile/resume", { method: "POST", body: new FormData(form) });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok || typeof payload.resumeFileName !== "string") {
        setError(payload?.error?.message || "Resume upload failed. Please try again.");
        return;
      }
      setCurrentFile(payload.resumeFileName);
      form.reset();
      setMessage("Your PDF resume has been saved privately.");
    } catch {
      setError("Could not reach ZibaHub. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  async function removeResume() {
    if (pending || !currentFile) return;
    setPending(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/profile/resume", { method: "DELETE" });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setError(payload?.error?.message || "Could not remove the uploaded resume.");
        return;
      }
      setCurrentFile(null);
      setMessage("Uploaded resume removed.");
    } catch {
      setError("Could not reach ZibaHub. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card" style={{ display: "grid", gap: 12, marginTop: 20 }}>
      <h2>Private PDF resume</h2>
      <p>Upload a PDF up to 3.5 MB. Employers can download it only after you apply for one of their ZibaHub jobs.</p>
      {currentFile ? (
        <div className="row" style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
          <span><strong>{currentFile}</strong></span>
          <span className="row">
            <a href="/api/profile/resume">Download</a>
            <button className="btn-line" type="button" onClick={removeResume} disabled={pending}>Remove</button>
          </span>
        </div>
      ) : <p>No PDF resume uploaded.</p>}
      <form onSubmit={upload} style={{ display: "grid", gap: 10 }}>
        <label>Choose PDF resume<input type="file" name="file" accept=".pdf,application/pdf" required disabled={pending} /></label>
        <button className="btn btn-amber" type="submit" disabled={pending}>{pending ? "Saving…" : currentFile ? "Replace resume" : "Upload resume"}</button>
      </form>
      {error ? <p className="error-box" role="alert">{error}</p> : null}
      {message ? <p className="notice" role="status">{message}</p> : null}
    </section>
  );
}
