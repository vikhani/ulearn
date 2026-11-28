import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HEARTBEAT_INTERVAL_MS, useHeartbeatTimer } from './useHeartbeatTimer'

type SetupOverrides = {
  lessonId?: string | null
  intervalMs?: number
}

describe('useHeartbeatTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function setup(overrides: SetupOverrides = {}) {
    let watched = 0
    const report = vi.fn()
    const hook = renderHook(() =>
      useHeartbeatTimer({
        lessonId: 'l1',
        getWatchedSeconds: () => watched,
        report,
        ...overrides,
      }),
    )
    return {
      ...hook,
      report,
      setWatched: (seconds: number) => {
        watched = seconds
      },
    }
  }

  it('posts a heartbeat every interval while playing', () => {
    const { result, report, setWatched } = setup()

    act(() => result.current.onStateChange('playing'))
    expect(report).not.toHaveBeenCalled()

    setWatched(10)
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))
    expect(report).toHaveBeenCalledExactlyOnceWith('l1', 10)

    setWatched(25)
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))
    expect(report).toHaveBeenCalledTimes(2)
    expect(report).toHaveBeenLastCalledWith('l1', 25)
  })

  it('flushes once and stops while paused', () => {
    const { result, report, setWatched } = setup()

    act(() => result.current.onStateChange('playing'))
    setWatched(30)
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))
    expect(report).toHaveBeenCalledTimes(1)

    setWatched(40)
    act(() => result.current.onStateChange('paused'))
    expect(report).toHaveBeenCalledTimes(2)
    expect(report).toHaveBeenLastCalledWith('l1', 40)

    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3))
    expect(report).toHaveBeenCalledTimes(2)
  })

  it('resumes the interval when playback restarts', () => {
    const { result, report } = setup()

    act(() => result.current.onStateChange('playing'))
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))
    act(() => result.current.onStateChange('paused'))
    expect(report).toHaveBeenCalledTimes(2)

    act(() => result.current.onStateChange('playing'))
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))
    expect(report).toHaveBeenCalledTimes(3)
  })

  it('flushes on end', () => {
    const { result, report } = setup()

    act(() => result.current.onStateChange('playing'))
    act(() => result.current.onStateChange('ended'))

    expect(report).toHaveBeenCalledExactlyOnceWith('l1', 0)
  })

  it('does not start a second interval on repeated playing events', () => {
    const { result, report } = setup()

    act(() => result.current.onStateChange('playing'))
    act(() => result.current.onStateChange('playing'))
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))

    expect(report).toHaveBeenCalledTimes(1)
  })

  it('cancels the timer on unmount', () => {
    const { result, report, unmount } = setup()

    act(() => result.current.onStateChange('playing'))
    unmount()
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 2))

    expect(report).not.toHaveBeenCalled()
  })

  it('reports nothing without a lesson id', () => {
    const { result, report } = setup({ lessonId: null })

    act(() => result.current.onStateChange('playing'))
    act(() => vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS))

    expect(report).not.toHaveBeenCalled()
  })
})
