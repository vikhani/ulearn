import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, problemResponse } from '@/test/courses'
import { studyPlanFixture } from '@/test/plans'
import { todayIso } from './format'
import { PlanForm } from './PlanForm'
import type { StudyPlan } from './types'

const { toastError, toastSuccess } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { error: toastError, success: toastSuccess },
}))

const fetchMock = vi.fn()

function renderForm(plan: StudyPlan | null = null) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return render(<PlanForm courseId="c1" plan={plan} />, { wrapper: Wrapper })
}

describe('PlanForm', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    toastError.mockReset()
    toastSuccess.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requires a target date and a commitment', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(await screen.findByText('Pick a target date')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a target date on or before the start', async () => {
    const user = userEvent.setup()
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: todayIso() },
    })
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(
      await screen.findByText('The target date must be after the plan start'),
    ).toBeInTheDocument()
  })

  it('rejects a weekly commitment below one', async () => {
    const user = userEvent.setup()
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: '2099-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Weekly commitment'), {
      target: { value: '0' },
    })
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(
      await screen.findByText('Enter at least one lesson per week'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('creates a plan and confirms it', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(jsonResponse(studyPlanFixture()))
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: '2099-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Weekly commitment'), {
      target: { value: '2' },
    })
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/plan'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          targetDate: '2099-01-01',
          weeklyCommitment: 2,
        }),
      }),
    )
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Plan created'),
    )
  })

  it('updates an existing plan', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(jsonResponse(studyPlanFixture()))
    renderForm(
      studyPlanFixture({
        startDate: '2026-01-01',
        targetDate: '2026-02-01',
        weeklyCommitment: 2,
      }),
    )

    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/plan'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          targetDate: '2026-02-01',
          weeklyCommitment: 2,
        }),
      }),
    )
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Plan updated'),
    )
  })

  it('removes an existing plan', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    renderForm(studyPlanFixture())

    await user.click(screen.getByRole('button', { name: 'Remove plan' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/plan'),
      expect.objectContaining({ method: 'DELETE' }),
    )
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Plan removed'),
    )
  })

  it('shows a server validation error inline', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(
      problemResponse(400, 'Invalid plan request', 'The commitment is invalid'),
    )
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: '2099-01-01' },
    })
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(
      await screen.findByText('The commitment is invalid'),
    ).toBeInTheDocument()
  })
})
