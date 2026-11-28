import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, problemResponse } from '@/test/courses'
import { goalFixture } from '@/test/plans'
import { GoalForm } from './GoalForm'
import type { Goal } from './types'

const { toastError, toastSuccess } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { error: toastError, success: toastSuccess },
}))

const fetchMock = vi.fn()

function renderForm(goal: Goal | null = null) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return render(<GoalForm courseId="c1" goal={goal} />, { wrapper: Wrapper })
}

describe('GoalForm', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    toastError.mockReset()
    toastSuccess.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requires a target date', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Save goal' }))

    expect(await screen.findByText('Pick a target date')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a past target date inline', async () => {
    const user = userEvent.setup()
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: '2000-01-01' },
    })
    await user.click(screen.getByRole('button', { name: 'Save goal' }))

    expect(
      await screen.findByText('The target date must not be in the past'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a percentage outside 0 to 100 inline', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('radio', { name: 'By percentage' }))
    fireEvent.change(screen.getByLabelText('Target percentage'), {
      target: { value: '150' },
    })
    await user.click(screen.getByRole('button', { name: 'Save goal' }))

    expect(
      await screen.findByText(
        'The target percentage must be between 0 and 100',
      ),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('saves a date goal and confirms it', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(jsonResponse(goalFixture()))
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: '2099-01-01' },
    })
    await user.click(screen.getByRole('button', { name: 'Save goal' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/goal'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ targetType: 'DATE', targetDate: '2099-01-01' }),
      }),
    )
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Goal saved'))
  })

  it('saves a percentage goal', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(
      jsonResponse(
        goalFixture({
          targetType: 'PERCENT',
          targetDate: null,
          targetPercent: 75,
        }),
      ),
    )
    renderForm()

    await user.click(screen.getByRole('radio', { name: 'By percentage' }))
    fireEvent.change(screen.getByLabelText('Target percentage'), {
      target: { value: '75' },
    })
    await user.click(screen.getByRole('button', { name: 'Save goal' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/goal'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ targetType: 'PERCENT', targetPercent: 75 }),
      }),
    )
  })

  it('prefills and removes an existing goal', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    renderForm(goalFixture({ targetType: 'PERCENT', targetPercent: 40 }))

    expect(screen.getByRole('radio', { name: 'By percentage' })).toBeChecked()
    expect(screen.getByLabelText('Target percentage')).toHaveValue(40)

    await user.click(screen.getByRole('button', { name: 'Remove goal' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/courses/c1/goal'),
      expect.objectContaining({ method: 'DELETE' }),
    )
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Goal removed'),
    )
  })

  it('shows a server validation error inline', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValue(
      problemResponse(400, 'Invalid plan request', 'The target is invalid'),
    )
    renderForm()

    fireEvent.change(screen.getByLabelText('Target date'), {
      target: { value: '2099-01-01' },
    })
    await user.click(screen.getByRole('button', { name: 'Save goal' }))

    expect(await screen.findByText('The target is invalid')).toBeInTheDocument()
  })
})
