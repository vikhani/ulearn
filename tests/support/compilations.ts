import type { APIRequestContext } from '@playwright/test'
import { apiBaseUrl, ownerAuthHeaders } from './api'

type CompilationSummary = {
  id: string
}

/**
 * Removes every compilation owned by the bootstrap user so specs that assert over the whole list
 * start from a known empty state. Member courses are left untouched.
 */
export async function removeAllCompilations(
  request: APIRequestContext,
): Promise<void> {
  const response = await request.get(`${apiBaseUrl()}/api/compilations`, {
    headers: ownerAuthHeaders(),
  })
  if (!response.ok()) {
    throw new Error(
      `Could not list compilations (${response.status()}); is the backend running?`,
    )
  }

  const compilations = (await response.json()) as CompilationSummary[]
  for (const compilation of compilations) {
    await request.delete(`${apiBaseUrl()}/api/compilations/${compilation.id}`, {
      headers: ownerAuthHeaders(),
    })
  }
}

/** Reads one compilation's member course ids in order through the API. */
export async function compilationMemberIds(
  request: APIRequestContext,
  compilationId: string,
): Promise<string[]> {
  const response = await request.get(
    `${apiBaseUrl()}/api/compilations/${compilationId}`,
    { headers: ownerAuthHeaders() },
  )
  if (!response.ok()) {
    throw new Error(
      `Could not read compilation ${compilationId} (${response.status()})`,
    )
  }
  const compilation = (await response.json()) as {
    courses: { courseId: string }[]
  }
  return compilation.courses.map((course) => course.courseId)
}
