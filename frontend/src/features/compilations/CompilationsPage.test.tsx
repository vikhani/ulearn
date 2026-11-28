import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/courses'
import { compilationFixture } from '@/test/compilations'
import { renderRoute } from '@/test/providers'
import { CompilationsPage } from './CompilationsPage'

const fetchMock = vi.fn()

function mockApi(list: unknown[], created?: unknown) {
  fetchMock.mockImplementation(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      if (url.endsWith('/api/compilations') && method === 'POST') {
        return Promise.resolve(jsonResponse(created ?? compilationFixture()))
      }
      if (url.endsWith('/api/compilations')) {
        return Promise.resolve(jsonResponse(list))
      }
      return Promise.resolve(jsonResponse([]))
    },
  )
}

function renderPage() {
  return renderRoute(<CompilationsPage />, {
    route: '/compilations',
    path: '/compilations',
  })
}

describe('CompilationsPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists compilations with their member count and weighted progress', async () => {
    mockApi([
      compilationFixture({
        id: 'comp1',
        title: 'Math bundle',
        courses: [
          compilationFixture().courses[0],
          { ...compilationFixture().courses[0], courseId: 'c2', position: 1 },
        ],
        progress: { progressPercent: 60, completedLessons: 3, totalLessons: 5 },
      }),
    ])
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Math bundle' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 courses')).toBeInTheDocument()
    expect(screen.getByText('60% complete')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Math bundle/ })).toHaveAttribute(
      'href',
      '/compilations/comp1',
    )
  })

  it('shows an empty state with a call to action', async () => {
    mockApi([])
    renderPage()

    expect(await screen.findByText('No compilations yet')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Create your first compilation/ }),
    ).toBeInTheDocument()
  })

  it('creates a compilation from the dialog', async () => {
    const user = userEvent.setup()
    mockApi([], compilationFixture({ title: 'New bundle' }))
    renderPage()

    await user.click(screen.getByRole('button', { name: 'New compilation' }))
    await user.type(screen.getByLabelText('Title'), 'New bundle')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/compilations'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ title: 'New bundle' }),
        }),
      ),
    )
  })

  it('shows an error state and retries', async () => {
    const user = userEvent.setup()
    let fail = true
    fetchMock.mockImplementation(() => {
      if (fail) {
        return Promise.resolve(
          jsonResponse({ title: 'Server error', status: 500 }, 500),
        )
      }
      return Promise.resolve(jsonResponse([compilationFixture()]))
    })
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load your compilations.",
    )

    fail = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'My compilation' }),
      ).toBeInTheDocument(),
    )
  })
})
