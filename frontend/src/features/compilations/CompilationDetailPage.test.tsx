import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseFixture, jsonResponse } from '@/test/courses'
import {
  compilationCourseFixture,
  compilationFixture,
  compilationProgressFixture,
} from '@/test/compilations'
import { renderRoute } from '@/test/providers'
import { CompilationDetailPage } from './CompilationDetailPage'
import type { Compilation } from './types'

const fetchMock = vi.fn()

function mockDetail(current: () => Compilation, courses: unknown[]) {
  fetchMock.mockImplementation(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      if (url.endsWith('/api/courses')) {
        return Promise.resolve(jsonResponse(courses))
      }
      if (url.endsWith('/courses/order') && method === 'PUT') {
        return Promise.resolve(jsonResponse(current()))
      }
      if (url.includes('/courses/') && method === 'DELETE') {
        return Promise.resolve(jsonResponse(current()))
      }
      if (url.endsWith('/courses') && method === 'POST') {
        return Promise.resolve(jsonResponse(current()))
      }
      if (url.endsWith('/api/compilations/comp1') && method === 'PATCH') {
        return Promise.resolve(jsonResponse(current()))
      }
      if (url.endsWith('/api/compilations/comp1') && method === 'DELETE') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      if (url.endsWith('/api/compilations/comp1')) {
        return Promise.resolve(jsonResponse(current()))
      }
      return Promise.resolve(jsonResponse([]))
    },
  )
}

function renderDetail() {
  return renderRoute(<CompilationDetailPage />, {
    route: '/compilations/comp1',
    path: '/compilations/:id',
  })
}

const twoMemberCompilation = compilationFixture({
  courses: [
    compilationCourseFixture({ courseId: 'c1', name: 'Stub Study Playlist' }),
    compilationCourseFixture({
      courseId: 'c2',
      name: 'Second course',
      position: 1,
      lessonCount: 2,
      completedLessons: 2,
      totalLessons: 2,
      progressPercent: 100,
    }),
  ],
  progress: compilationProgressFixture({
    progressPercent: 60,
    completedLessons: 3,
    totalLessons: 5,
  }),
})

describe('CompilationDetailPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders members and weighted progress', async () => {
    mockDetail(
      () => twoMemberCompilation,
      [
        courseFixture({ id: 'c1', name: 'Stub Study Playlist' }),
        courseFixture({ id: 'c2', name: 'Second course' }),
      ],
    )
    renderDetail()

    expect(
      await screen.findByRole('heading', { name: 'My compilation' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Second course' })).toHaveAttribute(
      'href',
      '/courses/c2',
    )
    expect(screen.getByText('60%')).toBeInTheDocument()
    expect(
      screen.getByText('3 of 5 lessons complete across members.'),
    ).toBeInTheDocument()
    expect(screen.getByText('2/2 lessons')).toBeInTheDocument()
  })

  it('shows a not-found state for a foreign or missing compilation', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        jsonResponse({ title: 'Compilation not found', status: 404 }, 404),
      ),
    )
    renderDetail()

    expect(
      await screen.findByRole('heading', { name: 'Compilation not found' }),
    ).toBeInTheDocument()
  })

  it('adds an owned course to the compilation', async () => {
    const user = userEvent.setup()
    const initial = compilationFixture({
      courses: [compilationCourseFixture({ courseId: 'c1' })],
    })
    const updated = twoMemberCompilation
    let current = initial
    mockDetail(
      () => current,
      [
        courseFixture({ id: 'c1', name: 'Stub Study Playlist' }),
        courseFixture({ id: 'c2', name: 'Second course' }),
      ],
    )
    renderDetail()

    await screen.findByRole('heading', { name: 'My compilation' })
    current = updated
    await user.selectOptions(screen.getByLabelText('Add a course'), 'c2')
    await user.click(screen.getByRole('button', { name: 'Add course' }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/compilations/comp1/courses'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ courseId: 'c2' }),
        }),
      ),
    )
    expect(
      await screen.findByRole('link', { name: 'Second course' }),
    ).toBeInTheDocument()
  })

  it('removes a member from the compilation', async () => {
    const user = userEvent.setup()
    let current = twoMemberCompilation
    mockDetail(
      () => current,
      [
        courseFixture({ id: 'c1', name: 'Stub Study Playlist' }),
        courseFixture({ id: 'c2', name: 'Second course' }),
      ],
    )
    renderDetail()

    await screen.findByRole('link', { name: 'Second course' })
    current = compilationFixture({
      courses: [compilationCourseFixture({ courseId: 'c1' })],
    })
    await user.click(
      screen.getByRole('button', { name: 'Remove Second course' }),
    )

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/compilations/comp1/courses/c2'),
        expect.objectContaining({ method: 'DELETE' }),
      ),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('link', { name: 'Second course' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('reorders members with the arrow controls', async () => {
    const user = userEvent.setup()
    let current = twoMemberCompilation
    mockDetail(() => current, [])
    renderDetail()

    await screen.findByRole('link', { name: 'Second course' })
    current = compilationFixture({
      courses: [
        compilationCourseFixture({
          courseId: 'c2',
          name: 'Second course',
          position: 0,
        }),
        compilationCourseFixture({ courseId: 'c1', position: 1 }),
      ],
    })
    await user.click(
      screen.getByRole('button', { name: 'Move Stub Study Playlist down' }),
    )

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/compilations/comp1/courses/order'),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ courseIds: ['c2', 'c1'] }),
        }),
      ),
    )
  })

  it('renames the compilation', async () => {
    const user = userEvent.setup()
    let current = compilationFixture()
    mockDetail(() => current, [])
    renderDetail()

    const title = await screen.findByLabelText('Title')
    current = compilationFixture({ title: 'Renamed' })
    await user.clear(title)
    await user.type(title, 'Renamed')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/compilations/comp1'),
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ title: 'Renamed' }),
        }),
      ),
    )
  })

  it('deletes the compilation after confirmation', async () => {
    const user = userEvent.setup()
    mockDetail(() => compilationFixture(), [])
    renderDetail()

    await screen.findByRole('heading', { name: 'My compilation' })
    await user.click(screen.getByRole('button', { name: 'Delete compilation' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/compilations/comp1'),
        expect.objectContaining({ method: 'DELETE' }),
      ),
    )
  })
})
