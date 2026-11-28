import type { Goal, PlanStatusView, StudyPlan } from '@/features/plans/types'

export function goalFixture(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 'g1',
    courseId: 'c1',
    targetType: 'DATE',
    targetDate: '2099-01-01',
    targetPercent: null,
    createdAt: '2026-11-24T10:00:00Z',
    updatedAt: '2026-11-24T10:00:00Z',
    ...overrides,
  }
}

export function planStatusFixture(
  overrides: Partial<PlanStatusView> = {},
): PlanStatusView {
  return {
    status: 'ON_TRACK',
    requiredPacePerWeek: 1.5,
    expectedLessons: 1,
    completedLessons: 0,
    totalLessons: 3,
    shortfallLessons: 0,
    daysRemaining: 14,
    ...overrides,
  }
}

export function studyPlanFixture(
  overrides: Partial<StudyPlan> = {},
): StudyPlan {
  return {
    id: 'p1',
    courseId: 'c1',
    targetDate: '2099-01-01',
    weeklyCommitment: 2,
    startDate: '2026-11-24',
    createdAt: '2026-11-24T10:00:00Z',
    updatedAt: '2026-11-24T10:00:00Z',
    status: planStatusFixture(),
    ...overrides,
  }
}
