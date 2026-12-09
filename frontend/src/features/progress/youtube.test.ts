import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type PlayerOptions = {
  videoId: string
  playerVars: Record<string, number>
  events: {
    onReady: () => void
    onStateChange: (event: { data: number }) => void
    onError: () => void
  }
}

class FakePlayer {
  static last: FakePlayer | undefined
  readonly options: PlayerOptions
  currentTime = 0
  destroyed = false

  constructor(_element: HTMLElement, options: PlayerOptions) {
    this.options = options
    FakePlayer.last = this
  }

  getCurrentTime() {
    return this.currentTime
  }

  destroy() {
    this.destroyed = true
  }
}

function installFakeApi() {
  window.YT = { Player: FakePlayer } as unknown as typeof window.YT
}

async function loadModule() {
  vi.resetModules()
  return import('./youtube')
}

describe('youtube iframe api', () => {
  beforeEach(() => {
    FakePlayer.last = undefined
    document
      .querySelectorAll('script[src="https://www.youtube.com/iframe_api"]')
      .forEach((script) => script.remove())
    delete window.YT
    delete window.onYouTubeIframeAPIReady
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves immediately when the API is already present', async () => {
    installFakeApi()
    const { loadYouTubeIframeApi } = await loadModule()

    await expect(loadYouTubeIframeApi()).resolves.toBe(window.YT)
  })

  it('injects the script and resolves once the API signals ready', async () => {
    const { loadYouTubeIframeApi } = await loadModule()

    const pending = loadYouTubeIframeApi()
    const script = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    )
    expect(script).not.toBeNull()

    installFakeApi()
    window.onYouTubeIframeAPIReady?.()

    await expect(pending).resolves.toBe(window.YT)
  })

  it('rejects when the script fails to load', async () => {
    const { loadYouTubeIframeApi } = await loadModule()

    const pending = loadYouTubeIframeApi()
    const script = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    )
    script?.dispatchEvent(new Event('error'))

    await expect(pending).rejects.toThrow(
      'Failed to load the YouTube IFrame API',
    )
  })

  it('creates a player and maps playback states', async () => {
    installFakeApi()
    const { createYouTubePlayer } = await loadModule()
    const states: string[] = []
    const container = document.createElement('div')

    const playerPromise = createYouTubePlayer(container, {
      videoId: 'vid1',
      onStateChange: (state) => states.push(state),
      onError: vi.fn(),
    })
    await vi.waitFor(() => expect(FakePlayer.last).toBeDefined())
    FakePlayer.last?.options.events.onReady()
    const player = await playerPromise

    expect(FakePlayer.last?.options.videoId).toBe('vid1')
    FakePlayer.last!.currentTime = 12.7
    expect(player.getCurrentTime()).toBe(12.7)

    FakePlayer.last?.options.events.onStateChange({ data: 1 })
    FakePlayer.last?.options.events.onStateChange({ data: 2 })
    FakePlayer.last?.options.events.onStateChange({ data: 0 })
    FakePlayer.last?.options.events.onStateChange({ data: 99 })
    expect(states).toEqual(['playing', 'paused', 'ended', 'unstarted'])

    player.destroy()
    expect(FakePlayer.last?.destroyed).toBe(true)
    expect(container.childElementCount).toBe(0)
  })

  it('sets playerVars.start when a positive start is given', async () => {
    installFakeApi()
    const { createYouTubePlayer } = await loadModule()
    const playerPromise = createYouTubePlayer(document.createElement('div'), {
      videoId: 'vid1',
      startSeconds: 42,
      onStateChange: vi.fn(),
    })
    await vi.waitFor(() => expect(FakePlayer.last).toBeDefined())
    expect(FakePlayer.last?.options.playerVars.start).toBe(42)
    FakePlayer.last?.options.events.onReady()
    await playerPromise
  })

  it('omits playerVars.start when the start is zero or missing', async () => {
    installFakeApi()
    const { createYouTubePlayer } = await loadModule()
    const playerPromise = createYouTubePlayer(document.createElement('div'), {
      videoId: 'vid1',
      onStateChange: vi.fn(),
    })
    await vi.waitFor(() => expect(FakePlayer.last).toBeDefined())
    expect(FakePlayer.last?.options.playerVars).not.toHaveProperty('start')
    FakePlayer.last?.options.events.onReady()
    await playerPromise
  })

  it('reports player errors', async () => {
    installFakeApi()
    const { createYouTubePlayer } = await loadModule()
    const onError = vi.fn()
    const playerPromise = createYouTubePlayer(document.createElement('div'), {
      videoId: 'vid1',
      onStateChange: vi.fn(),
      onError,
    })
    await vi.waitFor(() => expect(FakePlayer.last).toBeDefined())
    FakePlayer.last?.options.events.onReady()
    await playerPromise

    FakePlayer.last?.options.events.onError()
    expect(onError).toHaveBeenCalled()
  })

  it('rejects when the player cannot be created', async () => {
    window.YT = {
      Player: class {
        constructor() {
          throw new Error('bad video')
        }
      },
    } as unknown as typeof window.YT
    const { createYouTubePlayer } = await loadModule()

    await expect(
      createYouTubePlayer(document.createElement('div'), {
        videoId: 'vid1',
        onStateChange: vi.fn(),
      }),
    ).rejects.toThrow('bad video')
  })
})
