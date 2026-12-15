import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/courses'
import { createTestQueryClient } from '@/test/providers'
import { AppLayout } from './AppLayout'

describe('AppLayout', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ theme: 'LIGHT', defaultCourseVisibility: 'PRIVATE' }),
      ),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.theme
  })

  it('renders the nav links and the routed content', () => {
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/courses']}>
          <AppLayout />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ulearn' })).toHaveAttribute(
      'href',
      '/courses',
    )
    expect(screen.getByRole('link', { name: 'Plans' })).toHaveAttribute(
      'href',
      '/plans',
    )
  })

  it('renders a sticky header holding a floating glass pill over the content', () => {
    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <MemoryRouter initialEntries={['/courses']}>
          <AppLayout />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('banner')).toHaveClass('sticky', 'top-0', 'z-40')
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveClass(
      'glass',
      'rounded-full',
    )

    const main = screen.getByRole('main')
    const position = screen
      .getByRole('banner')
      .compareDocumentPosition(main)
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
