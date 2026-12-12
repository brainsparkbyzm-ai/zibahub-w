export function defaultTradeListingScope(query: { sector?: string; trade?: string }) {
  return query.sector ? null : { tradeId: { not: null } as const };
}
