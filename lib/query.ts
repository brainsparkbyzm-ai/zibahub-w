export function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function pageNumber(value: string | undefined) {
  const page = Number(value || 1);
  if (!Number.isFinite(page) || page < 1) return 1;
  // Bound offset pagination so hostile page numbers cannot force huge database scans.
  return Math.min(500, Math.floor(page));
}
