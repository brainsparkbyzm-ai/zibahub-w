export const MIN_INDEXABLE_JOBS_FOR_COUNTRY_LANDING = 5;

export function hasIndexableCountryJobSupply(count: number): boolean {
  return Number.isSafeInteger(count) && count >= MIN_INDEXABLE_JOBS_FOR_COUNTRY_LANDING;
}

export function hasPublishedArticleHub(count: number): boolean {
  return Number.isSafeInteger(count) && count > 0;
}

export function hasPublishedDirectoryContent(count: number): boolean {
  return Number.isSafeInteger(count) && count > 0;
}
