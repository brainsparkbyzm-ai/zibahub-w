export type EmployerMarketPricing = {
  country: string;
  currency: string;
  COMPANY: number;
  FEATURED: number;
  PREMIUM: number;
  RECRUITER_MONTHLY: number;
  TRAINING_PROMOTION: number;
  SPONSORED_PLACEMENT: number;
};

// Launch-pilot prices, in the currency's minor unit. These are deliberately
// below large established job-board one-off advertising benchmarks.
const MARKET_PRICES: Record<string, Omit<EmployerMarketPricing, "country">> = {
  "United States": { currency: "USD", COMPANY: 3900, FEATURED: 5900, PREMIUM: 8900, RECRUITER_MONTHLY: 7900, TRAINING_PROMOTION: 3900, SPONSORED_PLACEMENT: 4900 },
  Canada: { currency: "CAD", COMPANY: 5500, FEATURED: 7900, PREMIUM: 11900, RECRUITER_MONTHLY: 10900, TRAINING_PROMOTION: 5500, SPONSORED_PLACEMENT: 6900 },
  "United Kingdom": { currency: "GBP", COMPANY: 2900, FEATURED: 4500, PREMIUM: 6900, RECRUITER_MONTHLY: 5900, TRAINING_PROMOTION: 2900, SPONSORED_PLACEMENT: 3900 },
  Germany: { currency: "EUR", COMPANY: 3500, FEATURED: 4900, PREMIUM: 7900, RECRUITER_MONTHLY: 6900, TRAINING_PROMOTION: 3500, SPONSORED_PLACEMENT: 4500 },
  France: { currency: "EUR", COMPANY: 3500, FEATURED: 4900, PREMIUM: 7900, RECRUITER_MONTHLY: 6900, TRAINING_PROMOTION: 3500, SPONSORED_PLACEMENT: 4500 },
  Australia: { currency: "AUD", COMPANY: 5900, FEATURED: 8900, PREMIUM: 12900, RECRUITER_MONTHLY: 11900, TRAINING_PROMOTION: 5900, SPONSORED_PLACEMENT: 7900 },
  "New Zealand": { currency: "NZD", COMPANY: 6500, FEATURED: 9500, PREMIUM: 13900, RECRUITER_MONTHLY: 12900, TRAINING_PROMOTION: 6500, SPONSORED_PLACEMENT: 8500 },
};

export const employerMarketCountries = [
  "United States",
  "Canada",
  "United Kingdom",
  "Germany",
  "France",
  "Australia",
  "New Zealand",
] as const;

const COUNTRY_ALIASES: Record<string, string> = {
  US: "United States",
  USA: "United States",
  CA: "Canada",
  UK: "United Kingdom",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  AU: "Australia",
  NZ: "New Zealand",
};

export function resolveEmployerMarket(country?: string | null): string | null {
  const raw = typeof country === "string" ? country.trim() : "";
  const normalized = COUNTRY_ALIASES[raw.toUpperCase()] || raw;
  return Object.keys(MARKET_PRICES).find((name) => name.toLowerCase() === normalized.toLowerCase()) || null;
}

export function isSupportedEmployerMarket(country?: string | null): boolean {
  return resolveEmployerMarket(country) !== null;
}

export function getEmployerMarketPricing(country?: string | null): EmployerMarketPricing {
  const market = resolveEmployerMarket(country);
  const selected = MARKET_PRICES[market || "United States"];
  return { country: market || "United States", ...selected };
}
