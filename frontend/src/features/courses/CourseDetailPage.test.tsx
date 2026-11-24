import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseDetailPage } from '@/features/courses/CourseDetailPage'
import { formatDate } from '@/features/courses/format'
import { createYouTubePlayer } from '@/features/progress/youtube'
import type { CourseProgress } from '@/features/progress/types'
import {
  courseFixture,
  jsonResponse,
  lessonFixture,
  problemResponse,
} from '@/test/courses'
import { courseProgressFixture, lessonProgressFixture } from '@/test/progress'
import { renderRoute } from '@/test/providers'
import type { Course } from '@/features/courses/types'

vi.mock('@/features/progress/youtube', () => ({
  createYouTubePlayer: vi.fn(),
}))

const createPlayerMock = vi.mocked(createYouTubePlayer)
const fetchMock = vi.fn()

function renderDetail(courseId = 'c1') {
  return renderRoute(<CourseDetailPage />, {
    route: `/courses/${courseId}`,
    path: '/courses/:id',
  })
}

function mockApi(course: Course, progress: CourseProgress) {
  fetchMock.mockImplementation((input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/progress'))
      return Promise.resolve(jsonResponse(progress))
    return Promise.resolve(jsonResponse(course))
  })
}

describe('CourseDetailPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    createPlayerMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows a loading state while the course loads', async () => {
    let resolve: (response: Response) => void = () => {}
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      if (String(input).endsWith('/progress'))
        return new Promise<Response>(() => {})
      return new Promise<Response>((done) => {
        resolve = done
      })
    })
    renderDetail()

    expect(screen.getByRole('status')).toHaveTextContent('Loading course…')

    resolve(jsonResponse(courseFixture()))
    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
  })

  it('renders metadata, ordered lessons, progress, and state badges', async () => {
    const course = courseFixture({
      lessons: [
        lessonFixture({
          id: 'l2',
          position: 1,
          title: 'Second lesson',
          durationSeconds: 140,
        }),
        lessonFixture({ id: 'l1', position: 0, title: 'First lesson' }),
        lessonFixture({
          id: 'l3',
          position: 2,
          title: 'Third lesson',
          available: false,
          durationSeconds: 65,
        }),
      ],
    })
    const progress = courseProgressFixture({
      progressPercent: 33.3,
      completedLessons: 1,
      lessons: [
        lessonProgressFixture({
          lessonId: 'l1',
          completed: true,
          state: 'COMPLETE',
        }),
        lessonProgressFixture({ lessonId: 'l2' }),
        lessonProgressFixture({ lessonId: 'l3' }),
      ],
    })
    mockApi(course, progress)
    renderDetail()

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Stub Study Playlist', { selector: 'p' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Last synced')).toBeInTheDocument()
    expect(
      screen.getByText(formatDate(course.lastSyncedAt)),
    ).toBeInTheDocument()
    expect(screen.getByText('Lessons').nextElementSibling).toHaveTextContent(
      '3',
    )
    expect(
      screen.getByRole('link', { name: 'Back to courses' }),
    ).toHaveAttribute('href', '/courses')

    expect(screen.getByText('1/3 complete · 33%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '33')
    expect(
      screen.getByText(
        'Progress is tracked only when you watch inside ulearn.',
      ),
    ).toBeInTheDocument()

    const rows = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveTextContent(/^1First lesson/)
    expect(rows[1]).toHaveTextContent(/^2Second lesson/)
    expect(rows[2]).toHaveTextContent(/^3Third lesson/)
    expect(within(rows[0]).getByText('1:35')).toBeInTheDocument()
    expect(within(rows[1]).getByText('2:20')).toBeInTheDocument()
    expect(within(rows[0]).getByText('Complete')).toBeInTheDocument()
    expect(within(rows[1]).getByText('In progress')).toBeInTheDocument()
    expect(
      within(rows[2]).getByText('Unavailable — mark complete manually'),
    ).toBeInTheDocument()
    expect(
      within(rows[0]).getByRole('link', {
        name: 'Open First lesson on YouTube',
      }),
    ).toHaveAttribute('href', 'https://www.youtube.com/watch?v=stubVideo001')
  })

  it('shows an empty state and undefined progress for a course without lessons', async () => {
    mockApi(
      courseFixture({ lessonCount: 0, hasLessons: false, lessons: [] }),
      courseProgressFixture({
        progressPercent: null,
        completedLessons: 0,
        totalLessons: 0,
        lessons: [],
      }),
    )
    renderDetail()

    expect(
      await screen.findByText('This course has no lessons yet.'),
    ).toBeInTheDocument()
    expect(screen.getByText('No lessons')).toBeInTheDocument()
  })

  it('shows a not-found state for a missing or foreign course', async () => {
    fetchMock.mockResolvedValue(problemResponse(404, 'Course not found'))
    renderDetail('missing')

    expect(
      await screen.findByRole('heading', { name: 'Course not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to courses' }),
    ).toHaveAttribute('href', '/courses')
  })

  it('shows an error state and retries the course request', async () => {
    const user = userEvent.setup()
    let courseFails = true
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/progress'))
        return Promise.resolve(jsonResponse(courseProgressFixture()))
      return Promise.resolve(
        courseFails
          ? problemResponse(500, 'Server error')
          : jsonResponse(courseFixture()),
      )
    })
    renderDetail()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load this course.",
    )

    courseFails = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
  })

  it('mounts the player when an available lesson is selected', async () => {
    const user = userEvent.setup()
    mockApi(courseFixture(), courseProgressFixture())
    createPlayerMock.mockResolvedValue({
      getCurrentTime: () => 0,
      destroy: vi.fn(),
    })
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    expect(
      screen.getByText('Select an available lesson to start watching.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'First lesson' }))

    await waitFor(() => expect(createPlayerMock).toHaveBeenCalledTimes(1))
    expect(createPlayerMock.mock.calls[0][1]).toMatchObject({
      videoId: 'stubVideo001',
    })
    expect(
      screen.queryByText('Select an available lesson to start watching.'),
    ).not.toBeInTheDocument()
  })

  it('marks a lesson complete and updates progress after a heartbeat', async () => {
    const user = userEvent.setup()
    const course = courseFixture()
    let completed = false
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (url.endsWith('/heartbeat')) {
          completed = true
          expect(init?.method).toBe('POST')
          return Promise.resolve(
            jsonResponse(
              lessonProgressFixture({
                lessonId: 'l1',
                completed: true,
                state: 'COMPLETE',
              }),
            ),
          )
        }
        if (url.endsWith('/progress')) {
          return Promise.resolve(
            jsonResponse(
              completed
                ? courseProgressFixture({
                    progressPercent: 33.3,
                    completedLessons: 1,
                    lessons: [
                      lessonProgressFixture({
                        lessonId: 'l1',
                        completed: true,
                        state: 'COMPLETE',
                      }),
                      lessonProgressFixture({ lessonId: 'l2' }),
                      lessonProgressFixture({ lessonId: 'l3' }),
                    ],
                  })
                : courseProgressFixture(),
            ),
          )
        }
        return Promise.resolve(jsonResponse(course))
      },
    )

    let options: Parameters<typeof createYouTubePlayer>[1] | undefined
    createPlayerMock.mockImplementation((_container, playerOptions) => {
      options = playerOptions
      return Promise.resolve({ getCurrentTime: () => 95, destroy: vi.fn() })
    })
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    expect(screen.getByText('0/3 complete · 0%')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'First lesson' }))
    await waitFor(() => expect(createPlayerMock).toHaveBeenCalled())

    act(() => {
      options?.onStateChange('playing')
      options?.onStateChange('paused')
    })

    expect(await screen.findByText('1/3 complete · 33%')).toBeInTheDocument()
    const firstRow = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getAllByRole('listitem')[0]
    expect(within(firstRow).getByText('Complete')).toBeInTheDocument()
  })
})
