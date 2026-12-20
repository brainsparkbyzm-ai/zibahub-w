const SERVICE_REQUEST_INTRO = /^(?:looking\\s+for|book(?:ing)?|request(?:ing)?|find(?:ing)?|get(?:ting)?\\s+(?:a\\s+)?quote(?:\\s+for)?|quote\\s+for)\\b/i;
const SERVICE_REQUEST_NEED = /^need(?:s)?\\s+(?:an?\\s+)?(?:electrician|plumber|welder|carpenter|roofer|hvac technician|mechanic|pipefitter)\\b.*\\b(?:to|for)\\s+(?:fix|repair|replace|install|wire|unblock|inspect|service)\\b/i;

/**
 * Rejects consumer service requests that job aggregators sometimes return
 * alongside employment vacancies (for example, "Looking for an electrician
 * to replace a faulty light switch").
 */
export function isLikelyServiceRequestTitle(title: string): boolean {
  const normalized = title.trim().replace(/\\s+/g, " ");
  return SERVICE_REQUEST_INTRO.test(normalized) || SERVICE_REQUEST_NEED.test(normalized);
}
