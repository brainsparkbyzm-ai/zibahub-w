"use client";

import { useCallback, useEffect, useState } from "react";

type CheckState = {
  ok: boolean;
  database?: { ok: boolean; latencyMs?: number };
  email?: { configured: boolean };
};

export function SystemCheck() {
  const [check, setCheck] = useState<CheckState | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/system-check", { cache: "no-store" });
      const payload = await response.json() as CheckState;
      setCheck(payload);
    } catch {
      setCheck(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function sendTestEmail() {
    setSending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/system-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-test-email" }),
      });
      const payload = await response.json() as { message?: string };
      setMessage(payload.message || (response.ok ? "Test email sent." : "The email test could not be completed."));
    } catch {
      setMessage("The email test could not reach the server.");
    } finally {
      setSending(false);
      await refresh();
    }
  }

  return (
    <section className="zh-system-check" aria-live="polite">
      <div className="zh-system-check-grid">
        <article className="zh-system-check-card">
          <span className="zh-system-check-label">Database connection</span>
          <strong>{loading ? "Checking…" : check?.database?.ok ? "Connected" : "Unavailable"}</strong>
          <small>{check?.database?.latencyMs != null ? `SELECT 1 · ${check.database.latencyMs} ms` : "Live database ping"}</small>
        </article>
        <article className="zh-system-check-card">
          <span className="zh-system-check-label">SMTP configuration</span>
          <strong>{loading ? "Checking…" : check?.email?.configured ? "Configured" : "Not configured"}</strong>
          <small>Provider details and credentials stay private</small>
        </article>
      </div>
      <div className="zh-system-check-actions">
        <button type="button" className="btn-line" onClick={() => void refresh()} disabled={loading || sending}>
          Refresh checks
        </button>
        <button type="button" className="btn" onClick={() => void sendTestEmail()} disabled={loading || sending || !check?.email?.configured}>
          {sending ? "Sending test email…" : "Send test email to my admin address"}
        </button>
      </div>
      {message ? <p className="zh-system-check-message" role="status">{message}</p> : null}
      {!loading && check?.ok === false ? <p className="zh-system-check-error" role="alert">Database connectivity needs attention.</p> : null}
    </section>
  );
}
