export type ProgressState = 'IN_PROGRESS' | 'COMPLETE'

export type LessonProgress = {
  lessonId: string
  state: ProgressState
  completed: boolean
  manualOverride: boolean
  maxWatchedSeconds: number
  resumePositionSeconds: number
}

export type CourseProgress = {
  courseId: string
  progressPercent: number | null
  completedLessons: number
  totalLessons: number
  complete: boolean
  lessons: LessonProgress[]
}
