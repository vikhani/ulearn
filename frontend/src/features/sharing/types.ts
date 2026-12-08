export type ShareResourceType = 'COURSE' | 'COMPILATION'

export type ShareVisibility = 'PRIVATE' | 'SHARED'

/**
 * An active share link. `slug` is the owner-chosen alias, or null for a generated link. `url` is
 * present on creation and for any listed link with a slug; a generated link's token is never
 * stored, so its `url` is null when listed.
 */
export type Share = {
  id: string
  resourceType: ShareResourceType
  resourceId: string
  url: string | null
  slug: string | null
  createdAt: string
}

export type PublicLesson = {
  position: number
  title: string
  durationSeconds: number
  available: boolean
  youtubeUrl: string
}

export type PublicCourse = {
  name: string
  playlistTitle: string
  lessons: PublicLesson[]
}

export type PublicCompilationCourse = {
  name: string
  position: number
  lessonCount: number
  lessons: PublicLesson[]
}

export type PublicCompilation = {
  title: string
  courses: PublicCompilationCourse[]
}

export type PublicShare = {
  resourceType: ShareResourceType
  course: PublicCourse | null
  compilation: PublicCompilation | null
}
