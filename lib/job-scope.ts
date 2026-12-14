const PUBLIC_SECTORS = new Set(["hotels", "grocery", "trainers", "warehousing", "manufacturing", "engineering", "maintenance", "operations"]);

export function defaultTradeListingScope(query: { sector?: string; trade?: string }) {
  return query.sector && PUBLIC_SECTORS.has(query.sector)
    ? null
    : { tradeId: { not: null } as const };
}
