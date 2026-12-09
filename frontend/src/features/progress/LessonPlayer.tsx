import { Loader2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useHeartbeatTimer } from './useHeartbeatTimer'
import { createYouTubePlayer, type YouTubePlayer } from './youtube'

type LessonPlayerProps = {
  lessonId: string
  videoId: string
  title: string
  startSeconds?: number
  onHeartbeat: (lessonId: string, watchedSeconds: number) => void
}

type PlayerStatus = 'loading' | 'ready' | 'error'

/** Embeds one lesson's YouTube video and posts heartbeats while it plays. */
export function LessonPlayer({
  lessonId,
  videoId,
  title,
  startSeconds = 0,
  onHeartbeat,
}: LessonPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YouTubePlayer | null>(null)
  const startSecondsRef = useRef(startSeconds)
  const [status, setStatus] = useState<PlayerStatus>('loading')

  const getWatchedSeconds = useCallback(
    () => Math.floor(playerRef.current?.getCurrentTime() ?? 0),
    [],
  )
  const { onStateChange, stop } = useHeartbeatTimer({
    lessonId,
    getWatchedSeconds,
    report: onHeartbeat,
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let cancelled = false
    createYouTubePlayer(container, {
      videoId,
      startSeconds: startSecondsRef.current,
      onStateChange,
      onError: () => {
        if (!cancelled) setStatus('error')
      },
    })
      .then((player) => {
        if (cancelled) {
          player.destroy()
          return
        }
        playerRef.current = player
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
      stop()
      playerRef.current?.destroy()
      playerRef.current = null
    }
  }, [videoId, onStateChange, stop])

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-lg font-medium break-words">{title}</h2>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-muted">
        <div
          ref={containerRef}
          className="absolute inset-0"
          aria-label={title}
        />
        {status === 'loading' && (
          <div
            role="status"
            className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground"
          >
            <Loader2 className="animate-spin" aria-hidden />
            Loading player…
          </div>
        )}
        {status === 'error' && (
          <p
            role="alert"
            className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-destructive"
          >
            Couldn&apos;t load this lesson.
          </p>
        )}
      </div>
    </div>
  )
}
