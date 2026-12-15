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
import { studyPlanFixture } from '@/test/plans'
import { renderRoute } from '@/test/providers'
import type { Course } from '@/features/courses/types'

vi.mock('@/features/progress/youtube', () => ({
  createYouTubePlayer: vi.fn(),
}))

const { toastError, toastSuccess } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { error: toastError, success: toastSuccess } }))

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
    toastError.mockReset()
    toastSuccess.mockReset()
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
          maxWatchedSeconds: 95,
        }),
        lessonProgressFixture({ lessonId: 'l2', maxWatchedSeconds: 70 }),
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
    expect(
      screen.getByText('Lessons', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('3')
    expect(
      screen.getByRole('link', { name: 'Back to courses' }),
    ).toHaveAttribute('href', '/courses')

    expect(screen.getByText('1/3 complete · 33%')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'Course progress' }),
    ).toHaveAttribute('value', '33')
    expect(
      screen.getByText(
        'Progress is tracked only when you watch inside ulearn.',
      ),
    ).toBeInTheDocument()

    const lessonsList = screen.getByRole('list', { name: 'Lessons' })
    expect(lessonsList).toHaveClass('lg:absolute')
    expect(lessonsList).toHaveClass('lg:inset-0')
    expect(lessonsList).toHaveClass('lg:overflow-y-auto')
    expect(lessonsList).toHaveClass('lg:overscroll-contain')

    const listWrapper = lessonsList.parentElement
    expect(listWrapper).toHaveClass('lg:relative')
    expect(listWrapper).toHaveClass('lg:min-h-0')
    expect(listWrapper?.parentElement).not.toHaveClass('items-start')

    const rows = within(lessonsList).getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveTextContent(/^1First lesson/)
    expect(rows[1]).toHaveTextContent(/^2Second lesson/)
    expect(rows[2]).toHaveTextContent(/^3Third lesson/)
    expect(within(rows[0]).getByText('1:35')).toBeInTheDocument()
    expect(within(rows[1]).getByText('2:20')).toBeInTheDocument()
    expect(within(rows[0]).getByText('100%')).toBeInTheDocument()
    expect(within(rows[1]).getByText('50%')).toBeInTheDocument()
    expect(within(rows[2]).getByText('0%')).toBeInTheDocument()
    expect(
      within(rows[1]).getByRole('progressbar', {
        name: 'Watched progress: Second lesson',
      }),
    ).toHaveAttribute('value', '50')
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

  it('keeps each lesson title readable with the controls beneath it', async () => {
    const longTitle =
      'A very long lesson title that would otherwise collapse in the narrow list column'
    mockApi(
      courseFixture({ lessons: [lessonFixture({ title: longTitle })] }),
      courseProgressFixture(),
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })

    const row = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getByRole('listitem')
    const title = within(row).getByRole('button', { name: longTitle })

    expect(title).toHaveTextContent(longTitle)
    expect(title).not.toHaveClass('truncate')
    expect(title).toHaveClass('break-words')

    const metadata = title.parentElement?.parentElement?.nextElementSibling
    expect(metadata).not.toBeNull()
    const controls = within(metadata as HTMLElement)
    expect(controls.getByText('In progress')).toBeInTheDocument()
    expect(
      controls.getByRole('button', { name: `Mark complete: ${longTitle}` }),
    ).toBeInTheDocument()
    expect(controls.getByText('1:35')).toBeInTheDocument()
    expect(
      controls.getByRole('link', { name: `Open ${longTitle} on YouTube` }),
    ).toBeInTheDocument()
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
    mockApi(
      courseFixture(),
      courseProgressFixture({
        lessons: [
          lessonProgressFixture({ lessonId: 'l1', resumePositionSeconds: 30 }),
          lessonProgressFixture({ lessonId: 'l2' }),
          lessonProgressFixture({ lessonId: 'l3' }),
        ],
      }),
    )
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
      startSeconds: 30,
    })
    expect(
      screen.getByRole('heading', { name: 'First lesson' }),
    ).toBeInTheDocument()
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

  it('offers manual actions that match each lesson state', async () => {
    const course = courseFixture({
      lessons: [
        lessonFixture(),
        lessonFixture({ id: 'l2', position: 1, title: 'Second lesson' }),
        lessonFixture({
          id: 'l3',
          position: 2,
          title: 'Third lesson',
          available: false,
        }),
      ],
    })
    mockApi(
      course,
      courseProgressFixture({
        completedLessons: 1,
        progressPercent: 33.3,
        lessons: [
          lessonProgressFixture({
            lessonId: 'l1',
            completed: true,
            state: 'COMPLETE',
          }),
          lessonProgressFixture({ lessonId: 'l2' }),
          lessonProgressFixture({
            lessonId: 'l3',
            completed: true,
            state: 'COMPLETE',
            manualOverride: true,
          }),
        ],
      }),
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    const rows = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getAllByRole('listitem')

    expect(
      within(rows[0]).getByRole('button', {
        name: 'Mark not complete: First lesson',
      }),
    ).toBeEnabled()
    expect(
      within(rows[0]).queryByRole('button', {
        name: 'Mark complete: First lesson',
      }),
    ).not.toBeInTheDocument()
    expect(
      within(rows[0]).queryByRole('button', { name: /^Clear manual mark:/ }),
    ).not.toBeInTheDocument()

    expect(
      within(rows[1]).getByRole('button', {
        name: 'Mark complete: Second lesson',
      }),
    ).toBeEnabled()
    expect(
      within(rows[1]).queryByRole('button', { name: /^Clear manual mark:/ }),
    ).not.toBeInTheDocument()

    expect(
      within(rows[2]).getByRole('button', {
        name: 'Mark not complete: Third lesson',
      }),
    ).toBeEnabled()
    expect(
      within(rows[2]).getByRole('button', {
        name: 'Clear manual mark: Third lesson',
      }),
    ).toBeEnabled()
  })

  it('marks an unavailable lesson complete and counts it toward course progress', async () => {
    const user = userEvent.setup()
    const course = courseFixture({
      lessons: [
        lessonFixture(),
        lessonFixture({ id: 'l2', position: 1, title: 'Second lesson' }),
        lessonFixture({
          id: 'l3',
          position: 2,
          title: 'Third lesson',
          available: false,
        }),
      ],
    })
    let marked = false
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (init?.method === 'PUT') {
          expect(url).toContain('/api/courses/c1/lessons/l3/progress')
          expect(init.body).toBe(JSON.stringify({ completed: true }))
          marked = true
          return Promise.resolve(
            jsonResponse(
              lessonProgressFixture({
                lessonId: 'l3',
                completed: true,
                state: 'COMPLETE',
                manualOverride: true,
              }),
            ),
          )
        }
        if (url.endsWith('/progress')) {
          return Promise.resolve(
            jsonResponse(
              courseProgressFixture({
                completedLessons: marked ? 1 : 0,
                progressPercent: marked ? 33.3 : 0,
                lessons: [
                  lessonProgressFixture({ lessonId: 'l1' }),
                  lessonProgressFixture({ lessonId: 'l2' }),
                  lessonProgressFixture({
                    lessonId: 'l3',
                    completed: marked,
                    state: marked ? 'COMPLETE' : 'IN_PROGRESS',
                    manualOverride: marked,
                  }),
                ],
              }),
            ),
          )
        }
        return Promise.resolve(jsonResponse(course))
      },
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    expect(screen.getByText('0/3 complete · 0%')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Mark complete: Third lesson' }),
    )

    expect(await screen.findByText('1/3 complete · 33%')).toBeInTheDocument()
    expect(marked).toBe(true)
    const thirdRow = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getAllByRole('listitem')[2]
    expect(within(thirdRow).getByText('Complete')).toBeInTheDocument()
    expect(
      within(thirdRow).getByRole('button', {
        name: 'Clear manual mark: Third lesson',
      }),
    ).toBeEnabled()
  })

  it('clears a manual mark and restores automatic state', async () => {
    const user = userEvent.setup()
    const course = courseFixture()
    let cleared = false
    const lessonsFor = () => [
      lessonProgressFixture({
        lessonId: 'l1',
        completed: !cleared,
        state: cleared ? 'IN_PROGRESS' : 'COMPLETE',
        manualOverride: !cleared,
      }),
      lessonProgressFixture({ lessonId: 'l2' }),
      lessonProgressFixture({ lessonId: 'l3' }),
    ]
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (init?.method === 'DELETE') {
          expect(url).toContain('/api/courses/c1/lessons/l1/progress')
          cleared = true
          return Promise.resolve(
            jsonResponse(lessonProgressFixture({ lessonId: 'l1' })),
          )
        }
        if (url.endsWith('/progress')) {
          return Promise.resolve(
            jsonResponse(
              courseProgressFixture({
                completedLessons: cleared ? 0 : 1,
                progressPercent: cleared ? 0 : 33.3,
                lessons: lessonsFor(),
              }),
            ),
          )
        }
        return Promise.resolve(jsonResponse(course))
      },
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    expect(screen.getByText('1/3 complete · 33%')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Clear manual mark: First lesson',
      }),
    )

    expect(await screen.findByText('0/3 complete · 0%')).toBeInTheDocument()
    expect(cleared).toBe(true)
    const firstRow = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getAllByRole('listitem')[0]
    expect(within(firstRow).getByText('In progress')).toBeInTheDocument()
    expect(
      within(firstRow).queryByRole('button', { name: /^Clear manual mark:/ }),
    ).not.toBeInTheDocument()
    expect(
      within(firstRow).getByRole('button', {
        name: 'Mark complete: First lesson',
      }),
    ).toBeEnabled()
  })

  it('shows a toast and keeps the row unchanged when the lesson is gone', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (init?.method === 'PUT')
          return Promise.resolve(problemResponse(404, 'Lesson not found'))
        if (url.endsWith('/progress'))
          return Promise.resolve(jsonResponse(courseProgressFixture()))
        return Promise.resolve(jsonResponse(courseFixture()))
      },
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    await user.click(
      screen.getByRole('button', { name: 'Mark complete: Second lesson' }),
    )

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'This lesson is no longer in the course.',
        { description: 'Second lesson' },
      ),
    )
    expect(screen.getByText('0/3 complete · 0%')).toBeInTheDocument()
    const secondRow = within(
      screen.getByRole('list', { name: 'Lessons' }),
    ).getAllByRole('listitem')[1]
    expect(within(secondRow).getByText('In progress')).toBeInTheDocument()
    expect(
      within(secondRow).getByRole('button', {
        name: 'Mark complete: Second lesson',
      }),
    ).toBeEnabled()
  })

  it('opens the Plan tab with the goal form and the current plan status', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/courses/c1/goal'))
        return Promise.resolve(problemResponse(404, 'Goal not found'))
      if (url.endsWith('/api/courses/c1/plan'))
        return Promise.resolve(jsonResponse(studyPlanFixture()))
      if (url.endsWith('/progress'))
        return Promise.resolve(jsonResponse(courseProgressFixture()))
      return Promise.resolve(jsonResponse(courseFixture()))
    })
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })

    await user.click(screen.getByRole('tab', { name: 'Plan' }))

    expect(
      await screen.findByRole('heading', { name: 'Study plan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Save goal' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Save changes' }),
    ).toBeInTheDocument()
    expect(screen.getByText('On track')).toBeInTheDocument()
  })

  it('re-syncs the course, showing a spinner and refetching the lessons', async () => {
    const user = userEvent.setup()
    const resynced = courseFixture({
      lessonCount: 4,
      lessons: [
        ...courseFixture().lessons,
        lessonFixture({
          id: 'l4',
          position: 3,
          title: 'New lesson',
          videoId: 'stubVideo004',
        }),
      ],
    })
    let resolveResync: (response: Response) => void = () => {}
    let courseCalls = 0
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        if (url.endsWith('/resync')) {
          expect(init?.method).toBe('POST')
          return new Promise<Response>((done) => {
            resolveResync = done
          })
        }
        if (url.endsWith('/progress'))
          return Promise.resolve(jsonResponse(courseProgressFixture()))
        courseCalls += 1
        return Promise.resolve(
          jsonResponse(courseCalls > 1 ? resynced : courseFixture()),
        )
      },
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    await user.click(screen.getByRole('button', { name: 'Re-sync' }))

    expect(
      screen.getByRole('button', { name: /Re-syncing/ }),
    ).toBeDisabled()

    resolveResync(jsonResponse(resynced))

    expect(
      await screen.findByRole('button', { name: 'Re-sync' }),
    ).toBeEnabled()
    expect(await screen.findByText('New lesson')).toBeInTheDocument()
    expect(toastSuccess).toHaveBeenCalledWith('Course re-synced')
  })

  it('shows a retriable toast when re-sync is busy', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/resync'))
        return Promise.resolve(
          problemResponse(503, 'YouTube temporarily unavailable'),
        )
      if (url.endsWith('/progress'))
        return Promise.resolve(jsonResponse(courseProgressFixture()))
      return Promise.resolve(jsonResponse(courseFixture()))
    })
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    await user.click(screen.getByRole('button', { name: 'Re-sync' }))

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'YouTube is busy, try again later',
      ),
    )
    expect(screen.getByRole('button', { name: 'Re-sync' })).toBeEnabled()
  })

  it('shows a toast when the course is gone during re-sync', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/resync'))
        return Promise.resolve(problemResponse(404, 'Course not found'))
      if (url.endsWith('/progress'))
        return Promise.resolve(jsonResponse(courseProgressFixture()))
      return Promise.resolve(jsonResponse(courseFixture()))
    })
    renderDetail()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })
    await user.click(screen.getByRole('button', { name: 'Re-sync' }))

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('This course no longer exists.'),
    )
  })
})
