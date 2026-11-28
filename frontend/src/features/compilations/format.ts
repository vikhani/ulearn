/** Formats a 0–100 progress value, or an em dash when progress is undefined (no lessons). */
export function formatPercent(percent: number | null): string {
  if (percent === null || !Number.isFinite(percent)) return '—'
  return `${Math.round(percent)}%`
}
