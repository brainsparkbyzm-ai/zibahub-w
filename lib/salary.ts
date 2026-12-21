export type ImportedSalary = {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryType: "HOURLY" | "DAILY" | "ANNUAL" | "UNSPECIFIED";
};

const MAX_SALARY_CENTS = 2_147_483_647;

export function parseImportedSalary(value: string | null | undefined, fallbackCurrency = "USD"): ImportedSalary {
  if (!value) return { salaryMin: null, salaryMax: null, salaryCurrency: fallbackCurrency, salaryType: "UNSPECIFIED" };

  const currency = /CA\$|C\$|CAD\b/i.test(value) ? "CAD"
    : /£|GBP\b/i.test(value) ? "GBP"
    : /€|EUR\b/i.test(value) ? "EUR"
    : /US\$|USD\b/i.test(value) ? "USD"
    : fallbackCurrency;

  const amounts = [...value.matchAll(/\d[\d,]*(?:\.\d+)?\s*k?/gi)]
    .map(([raw]) => {
      const compact = raw.replace(/,/g, "").replace(/\s/g, "");
      const multiplier = /k$/i.test(compact) ? 1000 : 1;
      return Number(compact.replace(/k$/i, "")) * multiplier;
    })
    .filter((amount) => Number.isFinite(amount) && amount > 0);

  if (!amounts.length) return { salaryMin: null, salaryMax: null, salaryCurrency: currency, salaryType: "UNSPECIFIED" };

  const hourly = /hour|hourly|per\s*hr|\/\s*h\b|\bhr\b/i.test(value);
  const daily = /day|daily|per\s*diem|\/\s*day/i.test(value);
  const weekly = /week|weekly|per\s*week|\/\s*wk/i.test(value);
  const monthly = /month|monthly|per\s*month|\/\s*mo\b/i.test(value);
  const biweekly = /biweekly|bi-weekly|fortnight/i.test(value);
  const annual = /year|yearly|annual|annum|per\s*year|\/\s*yr/i.test(value);

  let multiplier = 1;
  let salaryType: ImportedSalary["salaryType"] = "UNSPECIFIED";
  if (hourly) salaryType = "HOURLY";
  else if (daily) salaryType = "DAILY";
  else if (weekly || monthly || biweekly || annual) {
    salaryType = "ANNUAL";
    multiplier = biweekly ? 26 : weekly ? 52 : monthly ? 12 : 1;
  }

  const normalized = amounts.map((amount) => amount * multiplier);
  // Clearly broken annual figures (for example £16/year) are not shown as real pay.
  const plausibleMinimum = salaryType === "ANNUAL" ? 1000 : salaryType === "DAILY" ? 5 : salaryType === "HOURLY" ? 1 : 0.01;
  if (normalized.some((amount) => amount < plausibleMinimum || amount * 100 > MAX_SALARY_CENTS)) {
    return { salaryMin: null, salaryMax: null, salaryCurrency: currency, salaryType: "UNSPECIFIED" };
  }

  // Never show numeric pay when the source does not state its period.
  // For example, "$30,000" could be hourly, monthly or annual depending on context.
  if (salaryType === "UNSPECIFIED") {
    return { salaryMin: null, salaryMax: null, salaryCurrency: currency, salaryType };
  }

  return {
    salaryMin: Math.round(Math.min(...normalized) * 100),
    salaryMax: Math.round(Math.max(...normalized) * 100),
    salaryCurrency: currency,
    salaryType,
  };
}
