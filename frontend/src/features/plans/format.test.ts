import { describe, expect, it } from 'vitest'
import { formatLessons, formatPace, statusLabel, todayIso } from './format'

describe('plans format helpers', () => {
  it('labels every plan status', () => {
    expect(statusLabel('ON_TRACK')).toBe('On track')
    expect(statusLabel('AHEAD')).toBe('Ahead')
    expect(statusLabel('BEHIND')).toBe('Behind')
    expect(statusLabel('COMPLETED')).toBe('Completed')
  })

  it('formats a pace with at most one decimal place', () => {
    expect(formatPace(1.5)).toBe('1.5')
    expect(formatPace(2)).toBe('2')
    expect(formatPace(0)).toBe('0')
    expect(formatPace(Number.POSITIVE_INFINITY)).toBe('0')
  })

  it('formats fractional lesson counts with at most two decimals', () => {
    expect(formatLessons(1)).toBe('1')
    expect(formatLessons(0.6666)).toBe('0.67')
    expect(formatLessons(Number.NaN)).toBe('0')
  })

  it('returns today as an ISO date string', () => {
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
