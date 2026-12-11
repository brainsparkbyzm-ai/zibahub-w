const INDUSTRY_SECTORS = new Set(["hotels", "grocery", "trainers"]);

export function defaultTradeListingScope(query: { sector?: string; trade?: string }) {
  return query.sector && INDUSTRY_SECTORS.has(query.sector)
    ? null
    : { tradeId: { not: null } as const };
}
