import { describe, expect, it } from 'vitest'
import { lessonWatchedPercent } from './format'

describe('lessonWatchedPercent', () => {
  it('computes the watched fraction of a duration as a percentage', () => {
    expect(lessonWatchedPercent(50, 100)).toBe(50)
    expect(lessonWatchedPercent(30, 120)).toBe(25)
  })

  it('rounds to the nearest whole percent', () => {
    expect(lessonWatchedPercent(1, 3)).toBe(33)
    expect(lessonWatchedPercent(2, 3)).toBe(67)
  })

  it('clamps to the 0–100 range', () => {
    expect(lessonWatchedPercent(150, 100)).toBe(100)
    expect(lessonWatchedPercent(-10, 100)).toBe(0)
  })

  it('returns zero when the duration is unknown', () => {
    expect(lessonWatchedPercent(50, 0)).toBe(0)
    expect(lessonWatchedPercent(50, -1)).toBe(0)
    expect(lessonWatchedPercent(50, Number.NaN)).toBe(0)
  })
})
