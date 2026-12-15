/**
 * Select a stable but manually offsettable YubHub result page. The offset lets
 * authorised batch runs discover later provider pages without waiting for UTC
 * midnight; each batch still respects the source and runtime budgets.
 */
export function selectYubHubPage(
  totalPages: number,
  utcDay: number,
  marketIndex: number,
  facetIndex: number,
  pageOffset = 0,
): number {
  const pages = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
  const safeDay = Number.isFinite(utcDay) ? Math.max(0, Math.floor(utcDay)) : 0;
  const safeMarket = Number.isFinite(marketIndex) ? Math.max(0, Math.floor(marketIndex)) : 0;
  const safeFacet = Number.isFinite(facetIndex) ? Math.max(0, Math.floor(facetIndex)) : 0;
  const safeOffset = Number.isSafeInteger(pageOffset) ? Math.min(500, Math.max(0, pageOffset)) : 0;
  return 1 + ((safeDay + safeMarket * 3 + safeFacet * 5 + safeOffset) % pages);
}
