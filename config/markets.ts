export const PRIMARY_MARKET_COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Australia",
  "New Zealand",
] as const;

export const SECONDARY_EMPLOYER_COUNTRIES = [
  "Netherlands",
  "Ireland",
  "Spain",
  "Italy",
] as const;

// Keep employer-submitted job markets in one source of truth for both the
// posting form and server-side validation. Primary markets appear first.
export const JOB_POSTING_COUNTRIES = [
  ...PRIMARY_MARKET_COUNTRIES,
  ...SECONDARY_EMPLOYER_COUNTRIES,
] as const;

export const JOB_POSTING_CURRENCIES = [
  "USD",
  "GBP",
  "CAD",
  "EUR",
  "AUD",
  "NZD",
] as const;

const currencyByCountry: Record<(typeof JOB_POSTING_COUNTRIES)[number], (typeof JOB_POSTING_CURRENCIES)[number]> = {
  "United States": "USD",
  "United Kingdom": "GBP",
  Canada: "CAD",
  Germany: "EUR",
  France: "EUR",
  Australia: "AUD",
  "New Zealand": "NZD",
  Netherlands: "EUR",
  Ireland: "EUR",
  Spain: "EUR",
  Italy: "EUR",
};

export function jobCurrencyForCountry(country: string) {
  return currencyByCountry[country as keyof typeof currencyByCountry] || "USD";
}
