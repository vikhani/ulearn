import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LessonPlayer } from './LessonPlayer'
import {
  createYouTubePlayer,
  type YouTubePlayer,
  type YouTubePlayerOptions,
} from './youtube'

vi.mock('./youtube', () => ({
  createYouTubePlayer: vi.fn(),
}))

const createPlayerMock = vi.mocked(createYouTubePlayer)

function fakePlayer(overrides: Partial<YouTubePlayer> = {}): YouTubePlayer {
  return {
    getCurrentTime: () => 0,
    destroy: vi.fn(),
    ...overrides,
  }
}

function renderPlayer(onHeartbeat = vi.fn()) {
  render(
    <LessonPlayer
      lessonId="l1"
      videoId="vid1"
      title="First lesson"
      onHeartbeat={onHeartbeat}
    />,
  )
  return onHeartbeat
}

function captureOptions() {
  let options: YouTubePlayerOptions | undefined
  createPlayerMock.mockImplementation((_container, playerOptions) => {
    options = playerOptions
    return Promise.resolve(fakePlayer({ getCurrentTime: () => 42 }))
  })
  return () => options as YouTubePlayerOptions
}

describe('LessonPlayer', () => {
  beforeEach(() => {
    createPlayerMock.mockReset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('shows the lesson title above the player', () => {
    createPlayerMock.mockResolvedValue(fakePlayer())
    renderPlayer()

    expect(
      screen.getByRole('heading', { name: 'First lesson' }),
    ).toBeInTheDocument()
  })

  it('shows a skeleton, then mounts the player for the lesson video', async () => {
    createPlayerMock.mockResolvedValue(fakePlayer())
    renderPlayer()

    expect(screen.getByRole('status')).toHaveTextContent('Loading player…')

    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    )
    expect(createPlayerMock).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ videoId: 'vid1' }),
    )
  })

  it('passes the start position through to the player', async () => {
    createPlayerMock.mockResolvedValue(fakePlayer())
    render(
      <LessonPlayer
        lessonId="l1"
        videoId="vid1"
        title="First lesson"
        startSeconds={42}
        onHeartbeat={vi.fn()}
      />,
    )

    await waitFor(() =>
      expect(createPlayerMock).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({ startSeconds: 42 }),
      ),
    )
  })

  it('reports heartbeats on pause and end with the watched time', async () => {
    const options = captureOptions()
    const onHeartbeat = renderPlayer()

    await waitFor(() => expect(createPlayerMock).toHaveBeenCalled())
    act(() => options().onStateChange('playing'))
    act(() => options().onStateChange('paused'))

    expect(onHeartbeat).toHaveBeenCalledWith('l1', 42)

    act(() => options().onStateChange('ended'))
    expect(onHeartbeat).toHaveBeenCalledTimes(2)
  })

  it('reports an error when the player fails to load', async () => {
    createPlayerMock.mockRejectedValue(new Error('api down'))
    renderPlayer()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load this lesson.",
    )
  })

  it('reports an error when the player signals an error', async () => {
    const options = captureOptions()
    renderPlayer()

    await waitFor(() => expect(createPlayerMock).toHaveBeenCalled())
    act(() => options().onError?.())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load this lesson.",
    )
  })

  it('destroys the player on unmount', async () => {
    const destroy = vi.fn()
    createPlayerMock.mockResolvedValue(fakePlayer({ destroy }))
    const { unmount } = render(
      <LessonPlayer
        lessonId="l1"
        videoId="vid1"
        title="First lesson"
        onHeartbeat={vi.fn()}
      />,
    )

    await waitFor(() => expect(createPlayerMock).toHaveBeenCalled())
    unmount()

    expect(destroy).toHaveBeenCalled()
  })

  it('destroys a player that resolves after unmount', async () => {
    let resolvePlayer: (player: YouTubePlayer) => void = () => {}
    createPlayerMock.mockReturnValue(
      new Promise<YouTubePlayer>((resolve) => {
        resolvePlayer = resolve
      }),
    )
    const { unmount } = render(
      <LessonPlayer
        lessonId="l1"
        videoId="vid1"
        title="First lesson"
        onHeartbeat={vi.fn()}
      />,
    )

    unmount()
    const destroy = vi.fn()
    await act(async () => {
      resolvePlayer(fakePlayer({ destroy }))
    })

    expect(destroy).toHaveBeenCalled()
  })
})
