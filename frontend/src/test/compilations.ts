import type {
  Compilation,
  CompilationCourse,
  CompilationProgress,
} from '@/features/compilations/types'

export function compilationCourseFixture(
  overrides: Partial<CompilationCourse> = {},
): CompilationCourse {
  return {
    courseId: 'c1',
    name: 'Stub Study Playlist',
    position: 0,
    lessonCount: 3,
    completedLessons: 0,
    totalLessons: 3,
    progressPercent: 0,
    ...overrides,
  }
}

export function compilationProgressFixture(
  overrides: Partial<CompilationProgress> = {},
): CompilationProgress {
  return {
    progressPercent: 0,
    completedLessons: 0,
    totalLessons: 3,
    ...overrides,
  }
}

export function compilationFixture(
  overrides: Partial<Compilation> = {},
): Compilation {
  return {
    id: 'comp1',
    title: 'My compilation',
    visibility: 'PRIVATE',
    createdAt: '2026-11-24T10:00:00Z',
    updatedAt: '2026-11-24T10:00:00Z',
    courses: [compilationCourseFixture()],
    progress: compilationProgressFixture(),
    ...overrides,
  }
}
