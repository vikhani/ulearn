import type { Page } from '@playwright/test'

/** Playback state codes the app maps from the IFrame Player's numeric states. */
export const YT_STATE = {
  ended: 0,
  playing: 1,
  paused: 2,
} as const

export type YouTubeStub = {
  players: number
  currentTime: number
  playerVars: Record<string, number> | null
  setCurrentTime: (seconds: number) => void
  emit: (state: number) => void
}

declare global {
  interface Window {
    __youtubeStub?: YouTubeStub
  }
}

/**
 * Replaces the YouTube IFrame Player API with a controllable stub before the app loads, so specs
 * drive playback deterministically instead of relying on the real embed (which needs network media
 * and is flaky). The stub implements only the surface `createYouTubePlayer` uses, and captures the
 * most recent player's `playerVars` (including `start`) for assertions.
 */
export async function stubYouTubePlayer(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const listeners = new Set<(event: { data: number }) => void>()
    const stub: YouTubeStub = {
      players: 0,
      currentTime: 0,
      playerVars: null,
      setCurrentTime(seconds: number) {
        stub.currentTime = seconds
      },
      emit(state: number) {
        for (const listener of listeners) listener({ data: state })
      },
    }
    window.__youtubeStub = stub

    class Player {
      private readonly removeListener: () => void

      constructor(
        _element: HTMLElement,
        options: {
          playerVars?: Record<string, number>
          events: {
            onReady: () => void
            onStateChange: (event: { data: number }) => void
          }
        },
      ) {
        stub.players += 1
        stub.playerVars = options.playerVars ?? null
        const listener = (event: { data: number }) =>
          options.events.onStateChange(event)
        listeners.add(listener)
        this.removeListener = () => {
          listeners.delete(listener)
          stub.players -= 1
        }
        void Promise.resolve().then(() => options.events.onReady())
      }

      getCurrentTime() {
        return stub.currentTime
      }

      destroy() {
        this.removeListener()
      }
    }

    ;(window as unknown as { YT: unknown }).YT = { Player }
  })
}
