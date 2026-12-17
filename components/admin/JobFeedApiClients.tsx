"use client";

import { useState, type FormEvent } from "react";

type PartnerClient = {
  id: string;
  name: string;
  keyPrefix: string;
  countryAllowlist: string[];
  scopes: string[];
  status: "ACTIVE" | "REVOKED";
  expiresAt: string;
  lastUsedAt: string | null;
  createdAt: string;
};

const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Germany", "France",
  "Netherlands", "Ireland", "Spain", "Italy", "Australia", "New Zealand",
];

export function JobFeedApiClients({ initialClients }: { initialClients: PartnerClient[] }) {
  const [clients, setClients] = useState(initialClients);
  const [name, setName] = useState("");
  const [countries, setCountries] = useState<string[]>([]);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    setCreatedKey(null);
    try {
      const response = await fetch("/api/admin/job-feed-clients", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, countryAllowlist: countries }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Could not create the partner API key.");
      }
      const { apiKey, ...client } = payload.data;
      setClients((current) => [client, ...current]);
      setCreatedKey(apiKey);
      setName("");
      setMessage("Partner API key created. Copy it now; it will not be shown again.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the partner API key.");
    } finally {
      setBusy(false);
    }
  }

  async function revokeClient(id: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/job-feed-clients", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Could not revoke this key.");
      }
      setClients((current) => current.map((client) =>
        client.id === id ? { ...client, status: "REVOKED" } : client
      ));
      setMessage("Partner API key revoked.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not revoke this key.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <section className="card" style={{ display: "grid", gap: 14 }}>
        <h2>Create partner API key</h2>
        <p>Generate a private key for a job board or integration partner. Keys are limited to selected countries, expire within 12 months and can be revoked here.</p>
        <form onSubmit={createClient} style={{ display: "grid", gap: 12 }}>
          <label>Partner name
            <input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required placeholder="e.g. Example Partner Board" />
          </label>
          <fieldset style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
            <legend>Country access (leave all unchecked for all supported countries)</legend>
            {COUNTRIES.map((country) => (
              <label key={country} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={countries.includes(country)}
                  onChange={(event) => setCountries((current) =>
                    event.target.checked ? [...current, country] : current.filter((item) => item !== country)
                  )}
                />
                {country}
              </label>
            ))}
          </fieldset>
          <button className="btn btn-amber" type="submit" disabled={busy || !name.trim()}>
            {busy ? "Working…" : "Create API key"}
          </button>
        </form>
        {createdKey ? (
          <div className="notice" role="status" style={{ display: "grid", gap: 8 }}>
            <strong>Copy this secret now. It cannot be retrieved again.</strong>
            <code style={{ overflowWrap: "anywhere" }}>{createdKey}</code>
            <button className="btn btn-ghost" type="button" onClick={() => navigator.clipboard.writeText(createdKey)}>Copy API key</button>
          </div>
        ) : null}
        {message ? <p role="status">{message}</p> : null}
        {error ? <p className="error-box" role="alert">{error}</p> : null}
      </section>

      <section className="card" style={{ display: "grid", gap: 12 }}>
        <h2>Partner keys</h2>
        {clients.length === 0 ? <p>No partner API keys have been created.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Partner</th><th>Access</th><th>Status</th><th>Expires</th><th>Last used</th><th /></tr></thead>
              <tbody>
                {clients.map((client) => (
                  <tr key={client.id}>
                    <td><strong>{client.name}</strong><br /><code>{client.keyPrefix}…</code></td>
                    <td>{client.countryAllowlist.length ? client.countryAllowlist.join(", ") : "All supported countries"}<br /><small>{client.scopes.join(", ")}</small></td>
                    <td>{client.status}</td>
                    <td>{new Date(client.expiresAt).toLocaleDateString()}</td>
                    <td>{client.lastUsedAt ? new Date(client.lastUsedAt).toLocaleString() : "Not used yet"}</td>
                    <td>{client.status === "ACTIVE" ? <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => revokeClient(client.id)}>Revoke</button> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card">
        <h2>Partner endpoint</h2>
        <p><code>GET https://www.zibahub.site/api/partner/jobs</code></p>
        <p>Send the key in an Authorization: Bearer header. Use optional country, page and limit query parameters. Maximum page size is 100 jobs.</p>
        <p>Only active, unexpired jobs with partner sharing enabled are returned. Imported provider listings remain excluded unless their redistribution rights have been verified and the permission flag has been explicitly enabled.</p>
      </section>
    </div>
  );
}
