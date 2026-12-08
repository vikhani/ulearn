import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseFixture, jsonResponse } from '@/test/courses'
import { renderRoute } from '@/test/providers'
import { shareFixture } from '@/test/sharing'
import { ShareDialog } from './ShareDialog'
import type { Share } from './types'

const fetchMock = vi.fn()

function mockShares(current: () => Share[]) {
  fetchMock.mockImplementation(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      if (url.endsWith('/api/courses/c1/shares') && method === 'POST') {
        return Promise.resolve(
          jsonResponse(
            shareFixture({ url: '/s/first-token', resourceType: 'COURSE' }),
            201,
          ),
        )
      }
      if (url.endsWith('/api/courses/c1/shares')) {
        return Promise.resolve(jsonResponse(current()))
      }
      if (url.endsWith('/api/shares/s1') && method === 'DELETE') {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      if (url.endsWith('/api/courses/c1') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body)) as { visibility: string }
        return Promise.resolve(
          jsonResponse(
            courseFixture({
              visibility: body.visibility as 'PRIVATE' | 'SHARED',
            }),
          ),
        )
      }
      return Promise.resolve(jsonResponse([]))
    },
  )
}

function renderDialog(visibility: 'PRIVATE' | 'SHARED' = 'PRIVATE') {
  return renderRoute(
    <ShareDialog
      open
      onOpenChange={() => {}}
      resourceType="COURSE"
      resourceId="c1"
      title="Stub Study Playlist"
      visibility={visibility}
    />,
  )
}

describe('ShareDialog', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('creates a link, shows the one-time URL, and copies it', async () => {
    const user = userEvent.setup()
    const copySpy = vi.spyOn(navigator.clipboard, 'writeText')
    mockShares(() => [])
    renderDialog()

    expect(await screen.findByText('No active links.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create link' }))

    const link = await screen.findByLabelText('New share link')
    const absolute = `${window.location.origin}/s/first-token`
    expect(link).toHaveValue(absolute)
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/shares'),
      expect.objectContaining({ method: 'POST' }),
    )

    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(copySpy).toHaveBeenCalledWith(absolute)
  })

  it('creates a link with an owner-chosen custom slug', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        const method = init?.method ?? 'GET'
        if (url.endsWith('/api/courses/c1/shares') && method === 'POST') {
          return Promise.resolve(
            jsonResponse(
              shareFixture({ url: '/s/my-study-plan', slug: 'my-study-plan' }),
              201,
            ),
          )
        }
        return Promise.resolve(jsonResponse([]))
      },
    )
    renderDialog()

    await user.type(
      await screen.findByLabelText('Custom link (optional)'),
      'my-study-plan',
    )
    await user.click(screen.getByRole('button', { name: 'Create link' }))

    const link = await screen.findByLabelText('New share link')
    expect(link).toHaveValue(`${window.location.origin}/s/my-study-plan`)
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/shares'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ link: 'my-study-plan' }),
      }),
    )
  })

  it('shows a custom link path in the active links list', async () => {
    mockShares(() => [
      shareFixture({
        resourceType: 'COURSE',
        slug: 'my-study-plan',
        url: '/s/my-study-plan',
      }),
    ])
    renderDialog('SHARED')

    expect(await screen.findByText('/s/my-study-plan')).toBeInTheDocument()
  })

  it('shows an inline error for an invalid custom link without calling the server', async () => {
    const user = userEvent.setup()
    mockShares(() => [])
    renderDialog()

    await user.type(
      await screen.findByLabelText('Custom link (optional)'),
      'bad link',
    )
    await user.click(screen.getByRole('button', { name: 'Create link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /letters, numbers/,
    )
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/shares'),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows the server message when a custom link is taken', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        const method = init?.method ?? 'GET'
        if (url.endsWith('/api/courses/c1/shares') && method === 'POST') {
          return Promise.resolve(
            jsonResponse(
              {
                title: 'Share link taken',
                detail: 'That share link is already taken',
                status: 409,
              },
              409,
            ),
          )
        }
        return Promise.resolve(jsonResponse([]))
      },
    )
    renderDialog()

    await user.type(
      await screen.findByLabelText('Custom link (optional)'),
      'taken-link',
    )
    await user.click(screen.getByRole('button', { name: 'Create link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That share link is already taken',
    )
  })

  it('lists active links and revokes one', async () => {
    const user = userEvent.setup()
    let shares: Share[] = [shareFixture({ resourceType: 'COURSE' })]
    mockShares(() => shares)
    renderDialog('SHARED')

    expect(
      await screen.findByRole('list', { name: 'Active share links' }),
    ).toBeInTheDocument()
    shares = []
    await user.click(screen.getByRole('button', { name: 'Revoke' }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/shares/s1'),
        expect.objectContaining({ method: 'DELETE' }),
      ),
    )
    expect(await screen.findByText('No active links.')).toBeInTheDocument()
  })

  it('switches visibility between private and shared', async () => {
    const user = userEvent.setup()
    mockShares(() => [])
    renderDialog('SHARED')

    await user.click(screen.getByRole('button', { name: 'Private' }))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/courses/c1'),
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ visibility: 'PRIVATE' }),
        }),
      ),
    )

    await user.click(screen.getByRole('button', { name: 'Shared' }))
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/courses/c1'),
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ visibility: 'SHARED' }),
        }),
      ),
    )
  })

  it('refreshes the active links after making the resource private', async () => {
    const user = userEvent.setup()
    let shares: Share[] = [shareFixture({ resourceType: 'COURSE' })]
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        const method = init?.method ?? 'GET'
        if (url.endsWith('/api/courses/c1/shares')) {
          return Promise.resolve(jsonResponse(shares))
        }
        if (url.endsWith('/api/courses/c1') && method === 'PATCH') {
          shares = []
          return Promise.resolve(
            jsonResponse(courseFixture({ visibility: 'PRIVATE' })),
          )
        }
        return Promise.resolve(jsonResponse([]))
      },
    )
    renderDialog('SHARED')

    expect(
      await screen.findByRole('list', { name: 'Active share links' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Private' }))

    expect(await screen.findByText('No active links.')).toBeInTheDocument()
  })

  it('shows the visibility controls reflecting the current state', async () => {
    mockShares(() => [])
    renderDialog('PRIVATE')

    expect(
      await screen.findByRole('button', { name: 'Private' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Shared' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('clears the one-time URL when that link is revoked', async () => {
    const user = userEvent.setup()
    let created = false
    fetchMock.mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)
        const method = init?.method ?? 'GET'
        if (url.endsWith('/api/courses/c1/shares') && method === 'POST') {
          created = true
          return Promise.resolve(
            jsonResponse(shareFixture({ url: '/s/first-token' }), 201),
          )
        }
        if (url.endsWith('/api/courses/c1/shares')) {
          return Promise.resolve(
            jsonResponse(
              created ? [shareFixture({ resourceType: 'COURSE' })] : [],
            ),
          )
        }
        if (url.endsWith('/api/shares/s1') && method === 'DELETE') {
          created = false
          return Promise.resolve(new Response(null, { status: 204 }))
        }
        return Promise.resolve(jsonResponse([]))
      },
    )
    renderDialog()

    await user.click(screen.getByRole('button', { name: 'Create link' }))
    expect(await screen.findByLabelText('New share link')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Revoke' }))
    await waitFor(() =>
      expect(screen.queryByLabelText('New share link')).not.toBeInTheDocument(),
    )
    expect(await screen.findByText('No active links.')).toBeInTheDocument()
  })
})
