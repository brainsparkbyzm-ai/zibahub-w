export function defaultTradeListingScope(query: { sector?: string }) {
  return query.sector ? null : { tradeId: { not: null } as const };
}
