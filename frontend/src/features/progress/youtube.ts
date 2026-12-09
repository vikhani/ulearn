/** The player's normalized playback state derived from the IFrame Player's numeric states. */
export type PlaybackState =
  'unstarted' | 'playing' | 'paused' | 'buffering' | 'cued' | 'ended'

export type YouTubePlayer = {
  getCurrentTime: () => number
  destroy: () => void
}

export type YouTubePlayerOptions = {
  videoId: string
  startSeconds?: number
  onStateChange: (state: PlaybackState) => void
  onError?: () => void
}

type YTPlayerInstance = {
  getCurrentTime: () => number
  destroy: () => void
}

type YTPlayerEvent = { data: number }

type YTNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      width: string
      height: string
      playerVars: Record<string, number>
      events: {
        onReady: () => void
        onStateChange: (event: YTPlayerEvent) => void
        onError: () => void
      }
    },
  ) => YTPlayerInstance
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const IFRAME_API_SRC = 'https://www.youtube.com/iframe_api'

const PLAYBACK_STATE_BY_CODE: Record<number, PlaybackState> = {
  [-1]: 'unstarted',
  0: 'ended',
  1: 'playing',
  2: 'paused',
  3: 'buffering',
  5: 'cued',
}

let apiPromise: Promise<YTNamespace> | null = null

/** Loads the YouTube IFrame Player API once and resolves when it is ready to create players. */
export function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (apiPromise) return apiPromise

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT)
      return
    }

    const previousHandler = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previousHandler?.()
      resolve(window.YT as YTNamespace)
    }

    if (!document.querySelector(`script[src="${IFRAME_API_SRC}"]`)) {
      const script = document.createElement('script')
      script.src = IFRAME_API_SRC
      script.async = true
      script.addEventListener('error', () =>
        reject(new Error('Failed to load the YouTube IFrame API')),
      )
      document.head.appendChild(script)
    }
  })

  return apiPromise
}

/**
 * Mounts a YouTube IFrame Player in a stable container. The player owns the DOM it creates so
 * React can keep reconciling the container; {@link YouTubePlayer.destroy} removes it again.
 */
export async function createYouTubePlayer(
  container: HTMLElement,
  { videoId, startSeconds = 0, onStateChange, onError }: YouTubePlayerOptions,
): Promise<YouTubePlayer> {
  const api = await loadYouTubeIframeApi()
  const target = document.createElement('div')
  target.className = 'h-full w-full'
  container.replaceChildren(target)

  const playerVars: Record<string, number> = { rel: 0, playsinline: 1 }
  if (startSeconds > 0) playerVars.start = Math.floor(startSeconds)

  const destroy = () => {
    instance.destroy()
    target.remove()
  }

  let instance: YTPlayerInstance
  return new Promise<YouTubePlayer>((resolve, reject) => {
    try {
      instance = new api.Player(target, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars,
        events: {
          onReady: () =>
            resolve({
              getCurrentTime: () => instance.getCurrentTime(),
              destroy,
            }),
          onStateChange: (event) =>
            onStateChange(PLAYBACK_STATE_BY_CODE[event.data] ?? 'unstarted'),
          onError: () => onError?.(),
        },
      })
    } catch (error) {
      target.remove()
      reject(
        error instanceof Error
          ? error
          : new Error('Failed to create the YouTube player'),
      )
    }
  })
}
