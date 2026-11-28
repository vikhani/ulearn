import { queryDb } from './db'

/**
 * Moves a course's plan start date into the past so its elapsed window (and therefore its derived
 * status) can be exercised deterministically. Creating a plan always starts the window today, so a
 * freshly created plan is never behind; specs backdate the row to reach the behind/on-track states.
 */
export async function backdatePlanStart(
  courseId: string,
  startDate: string,
): Promise<void> {
  const updated = await queryDb(
    'UPDATE study_plans SET start_date = $1 WHERE course_id = $2',
    [startDate, courseId],
  )
  if (updated !== 1) {
    throw new Error(
      `Expected one study plan for course ${courseId}, but updated ${updated}`,
    )
  }
}
