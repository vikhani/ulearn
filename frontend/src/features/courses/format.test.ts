import { describe, expect, it } from 'vitest'
import { formatDate, formatDuration } from './format'

describe('formatDuration', () => {
  it('formats seconds as minutes and zero-padded seconds', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(140)).toBe('2:20')
    expect(formatDuration(3600)).toBe('60:00')
  })

  it('shows a dash when the duration is unknown', () => {
    expect(formatDuration(0)).toBe('—')
    expect(formatDuration(-5)).toBe('—')
    expect(formatDuration(Number.NaN)).toBe('—')
  })
})

describe('formatDate', () => {
  it('formats an ISO timestamp as a short local date', () => {
    expect(formatDate('2026-11-24T10:00:00Z')).toBe(
      new Date('2026-11-24T10:00:00Z').toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    )
  })

  it('shows a dash for an invalid timestamp', () => {
    expect(formatDate('not-a-date')).toBe('—')
  })
})
