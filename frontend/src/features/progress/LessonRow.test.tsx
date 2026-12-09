import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Lesson } from '@/features/courses/types'
import { lessonFixture } from '@/test/courses'
import { lessonProgressFixture } from '@/test/progress'
import { renderRoute } from '@/test/providers'
import { LessonRow } from './LessonRow'
import type { LessonProgress } from './types'

type RowOverrides = {
  lesson?: Partial<Lesson>
  progress?: LessonProgress
  selected?: boolean
}

function renderRow(overrides: RowOverrides = {}) {
  const onSelect = vi.fn()
  renderRoute(
    <ol>
      <LessonRow
        courseId="c1"
        lesson={lessonFixture(overrides.lesson)}
        progress={overrides.progress ?? lessonProgressFixture()}
        selected={overrides.selected ?? false}
        onSelect={onSelect}
      />
    </ol>,
  )
  return onSelect
}

describe('LessonRow', () => {
  it('shows the watched percentage and a progress bar', () => {
    renderRow({
      lesson: { title: 'First lesson', durationSeconds: 100 },
      progress: lessonProgressFixture({ maxWatchedSeconds: 50 }),
    })

    const row = screen.getByRole('listitem')
    expect(within(row).getByText('50%')).toBeInTheDocument()
    expect(
      within(row).getByRole('progressbar', {
        name: 'Watched progress: First lesson',
      }),
    ).toHaveAttribute('value', '50')
  })

  it('shows zero percent when there is no watched time', () => {
    renderRow({
      lesson: { title: 'First lesson', durationSeconds: 100 },
      progress: lessonProgressFixture({ maxWatchedSeconds: 0 }),
    })

    expect(within(screen.getByRole('listitem')).getByText('0%')).toBeInTheDocument()
  })

  it('selects an available lesson', async () => {
    const user = userEvent.setup()
    const onSelect = renderRow({ lesson: { id: 'l1', title: 'First lesson' } })

    await user.click(screen.getByRole('button', { name: 'First lesson' }))

    expect(onSelect).toHaveBeenCalledWith('l1')
  })

  it('marks the selected lesson as current', () => {
    renderRow({ selected: true })

    expect(screen.getByRole('button', { name: 'First lesson' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('renders an unavailable lesson without a select button', () => {
    renderRow({
      lesson: { title: 'Secret lesson', available: false, durationSeconds: 65 },
    })

    expect(screen.getByText('Secret lesson')).toBeInTheDocument()
    expect(
      screen.getByText('Unavailable — mark complete manually'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Secret lesson' }),
    ).not.toBeInTheDocument()
  })
})
