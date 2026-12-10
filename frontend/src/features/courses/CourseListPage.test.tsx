import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseListPage } from '@/features/courses/CourseListPage'
import {
  BUSY_PLAYLIST,
  DUPLICATE_COURSE,
  INVALID_PLAYLIST_URL,
  UNAVAILABLE_PLAYLIST,
} from '@/features/courses/errors'
import { courseFixture, jsonResponse, problemResponse } from '@/test/courses'
import { renderRoute } from '@/test/providers'

const { toastSuccess, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: toastSuccess, error: toastError },
}))

const fetchMock = vi.fn()
const PLAYLIST_URL = 'https://www.youtube.com/playlist?list=PLstubStudy01'

function renderList() {
  return renderRoute(<CourseListPage />, { route: '/courses' })
}

function listResponse(courses: unknown[]) {
  return Promise.resolve(jsonResponse(courses))
}

async function openDialog() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Add course' }))
  return user
}

describe('CourseListPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    toastSuccess.mockReset()
    toastError.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows a loading state while courses load', async () => {
    let resolve: (response: Response) => void = () => {}
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith('/api/preferences')) {
        return Promise.resolve(
          jsonResponse({ theme: 'LIGHT', defaultCourseVisibility: 'PRIVATE' }),
        )
      }
      return new Promise<Response>((done) => {
        resolve = done
      })
    })
    renderList()

    expect(screen.getByRole('status')).toHaveTextContent('Loading courses…')

    resolve(jsonResponse([]))
    expect(await screen.findByText('No courses yet')).toBeInTheDocument()
  })

  it('shows the empty state with an add CTA', async () => {
    fetchMock.mockImplementation(() => listResponse([]))
    renderList()

    expect(await screen.findByText('No courses yet')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Add your first course' }),
    ).toBeInTheDocument()
  })

  it('lists courses with name, lesson count, progress, and a detail link', async () => {
    fetchMock.mockImplementation(() => listResponse([courseFixture()]))
    renderList()

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
    expect(screen.getByText('3 lessons')).toBeInTheDocument()
    expect(screen.getByText('0% complete')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Stub Study Playlist/ }),
    ).toHaveAttribute('href', '/courses/c1')
  })

  it('shows an error state and retries the request', async () => {
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(problemResponse(500, 'Server error')),
    )
    const user = userEvent.setup()
    renderList()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load your courses.",
    )

    fetchMock.mockImplementation(() => listResponse([courseFixture()]))
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
  })

  it('adds a course, closes the dialog, toasts, and prepends it', async () => {
    const existing = courseFixture({ id: 'c0', name: 'Existing course' })
    const added = courseFixture({ id: 'c1', name: 'Newly added course' })
    let courses = [existing]
    fetchMock.mockImplementation((_url, init: RequestInit = {}) => {
      if (init.method === 'POST') {
        courses = [added, ...courses]
        return Promise.resolve(jsonResponse(added, 201))
      }
      return listResponse(courses)
    })
    renderList()

    expect(await screen.findByText('Existing course')).toBeInTheDocument()
    const user = await openDialog()
    await user.type(screen.getByLabelText('Playlist URL'), PLAYLIST_URL)
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Course added'),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    const cards = screen.getAllByRole('link', { name: /course/i })
    expect(within(cards[0]).getByText('Newly added course')).toBeInTheDocument()
    expect(within(cards[1]).getByText('Existing course')).toBeInTheDocument()
  })

  it('sends the preferred course visibility when adding', async () => {
    const added = courseFixture({ id: 'c1' })
    const posts: RequestInit[] = []
    fetchMock.mockImplementation((url: string, init: RequestInit = {}) => {
      if (url.endsWith('/api/preferences')) {
        return Promise.resolve(
          jsonResponse({ theme: 'LIGHT', defaultCourseVisibility: 'SHARED' }),
        )
      }
      if (init.method === 'POST') {
        posts.push(init)
        return Promise.resolve(jsonResponse(added, 201))
      }
      return listResponse([])
    })
    renderList()
    const user = await openDialog()
    await user.type(screen.getByLabelText('Playlist URL'), PLAYLIST_URL)
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(posts).toHaveLength(1))
    expect(JSON.parse(String(posts[0].body))).toEqual({
      url: PLAYLIST_URL,
      visibility: 'SHARED',
    })
  })

  it('rejects a non-playlist URL before sending a request', async () => {
    fetchMock.mockImplementation(() => listResponse([]))
    renderList()
    const user = await openDialog()

    await user.type(
      screen.getByLabelText('Playlist URL'),
      'https://example.com/not-a-playlist',
    )
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      INVALID_PLAYLIST_URL,
    )
    expect(
      fetchMock.mock.calls.filter(
        ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
      ),
    ).toHaveLength(0)
  })

  it.each([
    { status: 400, message: INVALID_PLAYLIST_URL },
    { status: 409, message: DUPLICATE_COURSE },
    { status: 422, message: UNAVAILABLE_PLAYLIST },
  ])(
    'maps a $status response to an inline message',
    async ({ status, message }) => {
      fetchMock.mockImplementation((_url, init: RequestInit = {}) => {
        if (init.method === 'POST') {
          return Promise.resolve(problemResponse(status, 'Add failed'))
        }
        return listResponse([])
      })
      renderList()
      const user = await openDialog()

      await user.type(screen.getByLabelText('Playlist URL'), PLAYLIST_URL)
      await user.click(screen.getByRole('button', { name: 'Add' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(message)
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      expect(screen.getByLabelText('Playlist URL')).toHaveValue(PLAYLIST_URL)
      expect(toastSuccess).not.toHaveBeenCalled()
    },
  )

  it('keeps the input and toasts when YouTube is busy', async () => {
    fetchMock.mockImplementation((_url, init: RequestInit = {}) => {
      if (init.method === 'POST') {
        return Promise.resolve(
          problemResponse(503, 'YouTube temporarily unavailable'),
        )
      }
      return listResponse([])
    })
    renderList()
    const user = await openDialog()

    await user.type(screen.getByLabelText('Playlist URL'), PLAYLIST_URL)
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(toastError).toHaveBeenCalledWith(BUSY_PLAYLIST))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText('Playlist URL')).toHaveValue(PLAYLIST_URL)
  })

  it('disables the submit button while the add is pending', async () => {
    let resolve: (response: Response) => void = () => {}
    fetchMock.mockImplementation((_url, init: RequestInit = {}) => {
      if (init.method === 'POST') {
        return new Promise<Response>((done) => {
          resolve = done
        })
      }
      return listResponse([])
    })
    renderList()
    const user = await openDialog()

    await user.type(screen.getByLabelText('Playlist URL'), PLAYLIST_URL)
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(screen.getByRole('button', { name: 'Adding…' })).toBeDisabled()

    resolve(jsonResponse(courseFixture(), 201))
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Course added'),
    )
  })
})
