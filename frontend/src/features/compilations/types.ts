export type CompilationVisibility = 'PRIVATE' | 'SHARED'

export type CompilationCourse = {
  courseId: string
  name: string
  position: number
  lessonCount: number
  completedLessons: number
  totalLessons: number
  progressPercent: number | null
}

export type CompilationProgress = {
  progressPercent: number | null
  completedLessons: number
  totalLessons: number
}

export type Compilation = {
  id: string
  title: string
  visibility: CompilationVisibility
  createdAt: string
  updatedAt: string
  courses: CompilationCourse[]
  progress: CompilationProgress
}
