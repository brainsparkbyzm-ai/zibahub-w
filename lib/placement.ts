export const DEFAULT_PLACEMENT_DAYS = 30;

export function extendPlacementWindow(
  currentEnd: Date | null | undefined,
  now = new Date(),
  durationDays = DEFAULT_PLACEMENT_DAYS,
): Date {
  if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 365) {
    throw new RangeError("Placement duration must be between 1 and 365 days.");
  }
  const base = currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
  return new Date(base.getTime() + durationDays * 24 * 60 * 60 * 1000);
}
