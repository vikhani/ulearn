import type { PlanStatus } from './types'

const STATUS_LABELS: Record<PlanStatus, string> = {
  ON_TRACK: 'On track',
  AHEAD: 'Ahead',
  BEHIND: 'Behind',
  COMPLETED: 'Completed',
}

/** Human label for a derived plan status. */
export function statusLabel(status: PlanStatus): string {
  return STATUS_LABELS[status]
}

/** Formats a lessons-per-week pace with at most one decimal place. */
export function formatPace(pace: number): string {
  if (!Number.isFinite(pace) || pace <= 0) return '0'
  return pace.toFixed(1).replace(/\.0$/, '')
}

/** Formats a lesson count that may be fractional, with at most two decimal places. */
export function formatLessons(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Math.round(value * 100) / 100)
}

/** Today's local date as an ISO `yyyy-MM-dd` string, matching the date input format. */
export function todayIso(): string {
  const now = new Date()
  const offsetMs = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}
