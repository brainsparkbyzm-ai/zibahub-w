/**
 * Deterministically rotate a source-task queue across scheduled batches.
 * This prevents early countries/facets from consuming every run's request budget.
 */
export function selectRotatingSourceTasks<T>(
  tasks: readonly T[],
  batchOffset: number,
  perRun: number,
): T[] {
  if (!tasks.length || !Number.isSafeInteger(perRun) || perRun < 1) return [];
  const safeOffset = Number.isSafeInteger(batchOffset) ? Math.max(0, batchOffset) : 0;
  const count = Math.min(perRun, tasks.length);
  const start = (safeOffset * count) % tasks.length;
  return Array.from({ length: count }, (_, index) => tasks[(start + index) % tasks.length]);
}
