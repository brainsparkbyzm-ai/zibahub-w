"use client";

import { useState, type ReactNode, type FormEvent } from "react";

export function ApiForm({ action, children, submitLabel, method = "POST" }: { action: string; children?: ReactNode; submitLabel: string; method?: "POST" | "PATCH" }) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setMessage(null);

    try {
      const body = Object.fromEntries(new FormData(event.currentTarget).entries());
      const response = await fetch(action, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.ok) {
        setError(payload?.error?.message || "The request failed.");
        return;
      }

      setMessage(payload.message || "Saved.");
      if (payload.redirect) window.location.assign(payload.redirect);
    } catch {
      setError("Could not reach ZibaHub. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
      {children}
      {error ? <div className="error-box" role="alert">{error}</div> : null}
      {message ? <div className="notice" role="status">{message}</div> : null}
      <button className="btn btn-amber" type="submit" disabled={pending}>{pending ? "Working…" : submitLabel}</button>
    </form>
  );
}
