"use client";

import { useState } from "react";

export function SaveJobButton({ slug, initialSaved = false }: { slug: string; initialSaved?: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/jobs/" + encodeURIComponent(slug) + "/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      const payload = await response.json().catch(() => null);
      if (response.status === 401) {
        window.location.assign("/sign-in?next=" + encodeURIComponent(window.location.pathname + window.location.search));
        return;
      }
      if (!response.ok) {
        setError(payload?.error?.message || "Could not update saved jobs.");
        return;
      }
      setSaved(Boolean(payload?.data?.saved ?? payload?.saved ?? !saved));
    } catch {
      setError("Connection issue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="zh-job-save-control">
      <button
        type="button"
        className={`zh-job-save ${saved ? "is-saved" : ""}`}
        onClick={toggle}
        disabled={busy}
        aria-label={saved ? "Remove saved job" : "Save job"}
        aria-pressed={saved}
        title={saved ? "Remove saved job" : "Save job"}
      >
        <svg viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.8 8.8c0 5.1-8.8 10.3-8.8 10.3S3.2 13.9 3.2 8.8A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.7Z" />
        </svg>
      </button>
      {error ? <span className="zh-job-save-error" role="alert">{error}</span> : null}
    </span>
  );
}
