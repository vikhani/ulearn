import type { CourseProgress, LessonProgress } from '@/features/progress/types'

export function lessonProgressFixture(
  overrides: Partial<LessonProgress> = {},
): LessonProgress {
  return {
    lessonId: 'l1',
    state: 'IN_PROGRESS',
    completed: false,
    manualOverride: false,
    maxWatchedSeconds: 0,
    resumePositionSeconds: 0,
    ...overrides,
  }
}

export function courseProgressFixture(
  overrides: Partial<CourseProgress> = {},
): CourseProgress {
  return {
    courseId: 'c1',
    progressPercent: 0,
    completedLessons: 0,
    totalLessons: 3,
    complete: false,
    lessons: [
      lessonProgressFixture({ lessonId: 'l1' }),
      lessonProgressFixture({ lessonId: 'l2' }),
      lessonProgressFixture({ lessonId: 'l3' }),
    ],
    ...overrides,
  }
}
