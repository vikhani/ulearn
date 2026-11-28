export type GoalTargetType = 'DATE' | 'PERCENT'

export type Goal = {
  id: string
  courseId: string
  targetType: GoalTargetType
  targetDate: string | null
  targetPercent: number | null
  createdAt: string
  updatedAt: string
}

export type PlanStatus = 'ON_TRACK' | 'AHEAD' | 'BEHIND' | 'COMPLETED'

export type PlanStatusView = {
  status: PlanStatus
  requiredPacePerWeek: number
  expectedLessons: number
  completedLessons: number
  totalLessons: number
  shortfallLessons: number
  daysRemaining: number
}

export type StudyPlan = {
  id: string
  courseId: string
  targetDate: string
  weeklyCommitment: number
  startDate: string
  createdAt: string
  updatedAt: string
  status: PlanStatusView
}
