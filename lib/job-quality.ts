const SERVICE_REQUEST_INTRO = /^(?:looking\s+for|book(?:ing)?|request(?:ing)?|find(?:ing)?|get(?:ting)?\s+(?:a\s+)?quote(?:\s+for)?|quote\s+for)\b/i;
const SERVICE_REQUEST_NEED = /^need(?:s)?\s+(?:an?\s+)?(?:electrician|plumber|welder|carpenter|roofer|hvac technician|mechanic|pipefitter)\b.*\b(?:to|for)\s+(?:fix|repair|replace|install|wire|unblock|inspect|service)\b/i;

/**
 * Rejects consumer service requests that job aggregators sometimes return
 * alongside employment vacancies (for example, "Looking for an electrician
 * to replace a faulty light switch").
 */
export function isLikelyServiceRequestTitle(title: string): boolean {
  const normalized = title.trim().replace(/\s+/g, " ");
  return SERVICE_REQUEST_INTRO.test(normalized) || SERVICE_REQUEST_NEED.test(normalized);
}

/**
 * Returns a usable employer label only when the source provides an identifiable
 * organisation. Placeholder text is not a company name and must not be displayed.
 */
export function normalizeEmployerName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/\s+/g, " ").slice(0, 160);
  if (!normalized || /^(?:employer not listed|unknown(?: employer)?|not provided|not disclosed|n\/a|none|null|confidential employer)$/i.test(normalized)) {
    return null;
  }
  return normalized;
}

/** A provider snippet must contain enough detail to be useful to candidates. */
export const MIN_IMPORTED_JOB_DESCRIPTION_CHARS = 80;

export function hasMinimumImportedJobDescription(value: string): boolean {
  return value.trim().length >= MIN_IMPORTED_JOB_DESCRIPTION_CHARS;
}


const NON_TRADE_COMMERCIAL_TITLE = /\\b(business development (?:executive|manager|representative)|account executive|account manager|key account (?:manager|executive)|sales (?:manager|executive|representative|rep|development representative|development executive)|marketing manager|customer marketing manager|commercial manager|revenue manager|partnership manager|hospitality sales)\\b/i;

/**
 * Rejects clearly commercial sales, account-management and marketing vacancies
 * accidentally matched by trade/industry keywords. Technical roles such as
 * HVAC technicians, sales engineers and hands-on hospitality maintenance stay eligible.
 */
export function isLikelyNonTradeCommercialTitle(title: string): boolean {
  return NON_TRADE_COMMERCIAL_TITLE.test(title.trim().replace(/\\s+/g, " "));
}
