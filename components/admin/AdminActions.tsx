"use client";

import { useState } from "react";

export function AdminActions({ id, entity, statuses }: { id: string; entity: string; statuses: string[] }) {
  const [busy, setBusy] = useState(false);

  async function send(action: string, extra: Record<string, string> = {}) {
    if (busy) return;
    if (action === "delete" && !window.confirm("Delete this record? This cannot be undone.")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, entity, id, ...extra }),
      });
      const payload = await response.json();
      if (!response.ok) {
        window.alert(payload?.error?.message || "Action failed.");
        setBusy(false);
        return;
      }
      window.location.reload();
    } catch {
      window.alert("Action failed.");
      setBusy(false);
    }
  }

  return (
    <span className="zh-admin-actions">
      {statuses.map((status) => (
        <button
          key={status}
          className="btn-line zh-admin-btn"
          type="button"
          disabled={busy}
          onClick={() => send("status", { status })}
        >
          {status}
        </button>
      ))}
      <button
        className="btn-line zh-admin-btn zh-admin-btn--danger"
        type="button"
        disabled={busy}
        onClick={() => send("delete")}
      >
        Delete
      </button>
    </span>
  );
}
