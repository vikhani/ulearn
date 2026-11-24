import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseDetailPage } from '@/features/courses/CourseDetailPage'
import { formatDate } from '@/features/courses/format'
import {
  courseFixture,
  jsonResponse,
  lessonFixture,
  problemResponse,
} from '@/test/courses'
import { renderRoute } from '@/test/providers'

const fetchMock = vi.fn()

function renderDetail(courseId = 'c1') {
  return renderRoute(<CourseDetailPage />, {
    route: `/courses/${courseId}`,
    path: '/courses/:id',
  })
}

describe('CourseDetailPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows a loading state while the course loads', async () => {
    let resolve: (response: Response) => void = () => {}
    fetchMock.mockReturnValue(
      new Promise<Response>((done) => {
        resolve = done
      }),
    )
    renderDetail()

    expect(screen.getByRole('status')).toHaveTextContent('Loading course…')

    resolve(jsonResponse(courseFixture()))
    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
  })

  it('renders metadata and lessons in playlist order', async () => {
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
    fetchMock.mockResolvedValue(jsonResponse(course))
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

    const rows = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveTextContent(/^1First lesson/)
    expect(rows[1]).toHaveTextContent(/^2Second lesson/)
    expect(rows[2]).toHaveTextContent(/^3Third lesson/)
    expect(within(rows[0]).getByText('1:35')).toBeInTheDocument()
    expect(within(rows[1]).getByText('2:20')).toBeInTheDocument()
    expect(within(rows[0]).getByText('Available')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Unavailable')).toBeInTheDocument()
    expect(within(rows[0]).getByRole('link')).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=stubVideo001',
    )
  })

  it('shows an empty state for a course without lessons', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        courseFixture({ lessonCount: 0, hasLessons: false, lessons: [] }),
      ),
    )
    renderDetail()

    expect(
      await screen.findByText('This course has no lessons yet.'),
    ).toBeInTheDocument()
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

  it('shows an error state and retries the request', async () => {
    fetchMock.mockResolvedValueOnce(problemResponse(500, 'Server error'))
    const user = userEvent.setup()
    renderDetail()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load this course.",
    )

    fetchMock.mockResolvedValueOnce(jsonResponse(courseFixture()))
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
  })
})
