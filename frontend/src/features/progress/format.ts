/** The percentage of a Lesson watched, clamped to 0–100 and 0 when the duration is unknown. */
export function lessonWatchedPercent(
  maxWatchedSeconds: number,
  durationSeconds: number,
): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0
  const percent = (maxWatchedSeconds / durationSeconds) * 100
  return Math.round(Math.max(0, Math.min(100, percent)))
}
