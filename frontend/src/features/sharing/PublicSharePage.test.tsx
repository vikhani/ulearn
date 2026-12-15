import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, problemResponse } from '@/test/courses'
import { renderRoute } from '@/test/providers'
import {
  publicCompilationFixture,
  publicCourseFixture,
  publicLessonFixture,
  publicShareFixture,
} from '@/test/sharing'
import { PublicSharePage } from './PublicSharePage'

const fetchMock = vi.fn()

function mockPublicShare(body: unknown, status = 200) {
  fetchMock.mockImplementation(() =>
    Promise.resolve(jsonResponse(body, status)),
  )
}

function renderPage(token = 'share-token') {
  return renderRoute(<PublicSharePage />, {
    route: `/s/${token}`,
    path: '/s/:token',
  })
}

describe('PublicSharePage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders a shared course read-only without progress', async () => {
    mockPublicShare(publicShareFixture())
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Shared course')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Read-only view. Progress is not shared, and there is nothing to import.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Shared lessons' }).children,
    ).toHaveLength(2)
    expect(screen.queryByText(/complete/i)).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/public/shares/share-token'),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('keeps shared lesson titles readable with the metadata beneath them', async () => {
    const longTitle =
      'A very long shared lesson title that would otherwise collapse in the list'
    mockPublicShare(
      publicShareFixture({
        course: publicCourseFixture({
          lessons: [publicLessonFixture({ title: longTitle })],
        }),
      }),
    )
    renderPage()

    await screen.findByRole('heading', { name: 'Stub Study Playlist' })

    const row = within(
      screen.getByRole('list', { name: 'Shared lessons' }),
    ).getByRole('listitem')
    const title = within(row).getByText(longTitle)

    expect(title).toHaveTextContent(longTitle)
    expect(title).not.toHaveClass('truncate')
    expect(title).toHaveClass('break-words')

    const metadata = title.parentElement?.parentElement?.nextElementSibling
    expect(metadata).not.toBeNull()
    const controls = within(metadata as HTMLElement)
    expect(controls.getByText('1:35')).toBeInTheDocument()
    expect(
      controls.getByRole('link', { name: `Open ${longTitle} on YouTube` }),
    ).toBeInTheDocument()
  })

  it('renders a shared compilation with its ordered members', async () => {
    mockPublicShare(
      publicShareFixture({
        resourceType: 'COMPILATION',
        course: null,
        compilation: publicCompilationFixture(),
      }),
    )
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Study bundle' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Shared compilation')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('list', { name: 'Stub Study Playlist lessons' })
        .children,
    ).toHaveLength(2)
  })

  it('shows a not-found state for an invalid or revoked link', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(
        problemResponse(404, 'Share not found', 'Share not found'),
      ),
    )
    renderPage('revoked-token')

    expect(
      await screen.findByRole('heading', { name: "This link isn't available" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Sign in to ulearn' }),
    ).toHaveAttribute('href', '/login')
  })
})
