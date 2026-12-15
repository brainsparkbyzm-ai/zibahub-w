/**
 * Canonical identity for an external vacancy URL. Fragments do not identify
 * a different job; host casing and default ports are normalized by URL.
 */
export function sourceUrlIdentity(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}
