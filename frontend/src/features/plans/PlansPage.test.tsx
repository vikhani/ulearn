import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseFixture, jsonResponse, problemResponse } from '@/test/courses'
import { planStatusFixture, studyPlanFixture } from '@/test/plans'
import { renderRoute } from '@/test/providers'
import { PlansPage } from './PlansPage'

const fetchMock = vi.fn()

function mockApi(plans: unknown[], courses: unknown[]) {
  fetchMock.mockImplementation((input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/plans')) return Promise.resolve(jsonResponse(plans))
    if (url.endsWith('/api/courses'))
      return Promise.resolve(jsonResponse(courses))
    return Promise.resolve(jsonResponse([]))
  })
}

function renderPlans() {
  return renderRoute(<PlansPage />, { route: '/plans', path: '/plans' })
}

describe('PlansPage', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the owner plans with their course and status', async () => {
    mockApi(
      [
        studyPlanFixture({
          courseId: 'c1',
          status: planStatusFixture({ status: 'BEHIND', shortfallLessons: 1 }),
        }),
      ],
      [courseFixture({ id: 'c1', name: 'Stub Study Playlist' })],
    )
    renderPlans()

    expect(
      await screen.findByRole('heading', { name: 'Stub Study Playlist' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Behind/)).toBeInTheDocument()
    expect(screen.getByText('0/3 lessons')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Stub Study Playlist/ }),
    ).toHaveAttribute('href', '/courses/c1')
  })

  it('shows an empty state with a call to action', async () => {
    mockApi([], [])
    renderPlans()

    expect(await screen.findByText('No study plans yet')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Browse your courses' }),
    ).toHaveAttribute('href', '/courses')
  })

  it('shows an error state and retries', async () => {
    const user = userEvent.setup()
    let plansFail = true
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/plans'))
        return Promise.resolve(
          plansFail
            ? problemResponse(500, 'Server error')
            : jsonResponse([studyPlanFixture()]),
        )
      if (url.endsWith('/api/courses'))
        return Promise.resolve(
          jsonResponse([
            courseFixture({ id: 'c1', name: 'Stub Study Playlist' }),
          ]),
        )
      return Promise.resolve(jsonResponse([]))
    })
    renderPlans()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load your plans.",
    )

    plansFail = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Stub Study Playlist' }),
      ).toBeInTheDocument(),
    )
  })
})
