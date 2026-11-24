export type Lesson = {
  id: string
  position: number
  title: string
  videoId: string
  durationSeconds: number
  available: boolean
  youtubeUrl: string
}

export type Course = {
  id: string
  name: string
  sourceUrl: string
  playlistId: string
  playlistTitle: string
  lessonCount: number
  hasLessons: boolean
  createdAt: string
  lastSyncedAt: string
  lessons: Lesson[]
}
