import { useCallback, useEffect, useRef } from 'react'
import type { PlaybackState } from './youtube'

export const HEARTBEAT_INTERVAL_MS = 15_000

export type HeartbeatTimerOptions = {
  lessonId: string | null
  getWatchedSeconds: () => number
  report: (lessonId: string, watchedSeconds: number) => void
  intervalMs?: number
}

/**
 * Posts playback heartbeats: on an interval while playing, and once on pause/end — never while
 * paused. Timers stop on lesson change and on unmount. A failed report is ignored here; the next
 * tick retries.
 */
export function useHeartbeatTimer({
  lessonId,
  getWatchedSeconds,
  report,
  intervalMs = HEARTBEAT_INTERVAL_MS,
}: HeartbeatTimerOptions) {
  const reportRef = useRef(report)
  const getWatchedSecondsRef = useRef(getWatchedSeconds)
  useEffect(() => {
    reportRef.current = report
    getWatchedSecondsRef.current = getWatchedSeconds
  }, [report, getWatchedSeconds])

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const flush = useCallback(() => {
    if (lessonId) reportRef.current(lessonId, getWatchedSecondsRef.current())
  }, [lessonId])

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const onStateChange = useCallback(
    (state: PlaybackState) => {
      if (state === 'playing') {
        if (intervalRef.current === null) {
          intervalRef.current = setInterval(flush, intervalMs)
        }
        return
      }

      if (state === 'paused' || state === 'ended') {
        stop()
        flush()
      }
    },
    [flush, intervalMs, stop],
  )

  useEffect(() => {
    return stop
  }, [lessonId, stop])

  return { onStateChange, flush, stop }
}
