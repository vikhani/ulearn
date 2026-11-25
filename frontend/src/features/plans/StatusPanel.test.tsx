import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { planStatusFixture } from '@/test/plans'
import { StatusPanel } from './StatusPanel'

describe('StatusPanel', () => {
  it('reports an on-track plan with its pace and expected progress', () => {
    render(
      <StatusPanel
        status={planStatusFixture({
          status: 'ON_TRACK',
          requiredPacePerWeek: 1.5,
          expectedLessons: 1,
          completedLessons: 1,
          totalLessons: 3,
          daysRemaining: 14,
        })}
      />,
    )

    expect(screen.getByText('On track')).toBeInTheDocument()
    expect(screen.getByText('1 of 3 lessons')).toBeInTheDocument()
    expect(screen.getByText('1 lessons')).toBeInTheDocument()
    expect(screen.getByText('1.5 lessons/week')).toBeInTheDocument()
    expect(screen.getByText('14 days')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '33')
  })

  it('reports a behind plan with its shortfall', () => {
    render(
      <StatusPanel
        status={planStatusFixture({
          status: 'BEHIND',
          expectedLessons: 2,
          completedLessons: 0,
          shortfallLessons: 2,
        })}
      />,
    )

    expect(screen.getByText('Behind')).toBeInTheDocument()
    expect(screen.getByText('2 lessons behind schedule')).toBeInTheDocument()
  })

  it('reports a completed plan without a pace', () => {
    render(
      <StatusPanel
        status={planStatusFixture({
          status: 'COMPLETED',
          completedLessons: 3,
          totalLessons: 3,
          requiredPacePerWeek: 0,
        })}
      />,
    )

    expect(
      screen.getByText('Completed', { selector: 'span' }),
    ).toBeInTheDocument()
    expect(screen.getByText('3 of 3 lessons')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(
      screen.getByText('Course complete — this plan is finished.'),
    ).toBeInTheDocument()
  })

  it('formats remaining time and an overdue target', () => {
    const { rerender } = render(
      <StatusPanel status={planStatusFixture({ daysRemaining: 1 })} />,
    )
    expect(screen.getByText('1 day')).toBeInTheDocument()

    rerender(<StatusPanel status={planStatusFixture({ daysRemaining: 0 })} />)
    expect(screen.getByText('Due today')).toBeInTheDocument()

    rerender(<StatusPanel status={planStatusFixture({ daysRemaining: -3 })} />)
    expect(screen.getByText('3 days overdue')).toBeInTheDocument()
  })
})
