import type { Course, Lesson } from '@/features/courses/types'

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function problemResponse(
  status: number,
  title: string,
  detail: string = title,
) {
  return jsonResponse({ title, status, detail }, status)
}

export function lessonFixture(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: 'l1',
    position: 0,
    title: 'First lesson',
    videoId: 'stubVideo001',
    durationSeconds: 95,
    available: true,
    youtubeUrl: 'https://www.youtube.com/watch?v=stubVideo001',
    ...overrides,
  }
}

export function courseFixture(overrides: Partial<Course> = {}): Course {
  return {
    id: 'c1',
    name: 'Stub Study Playlist',
    sourceUrl: 'https://www.youtube.com/playlist?list=PLstubStudy01',
    playlistId: 'PLstubStudy01',
    playlistTitle: 'Stub Study Playlist',
    lessonCount: 3,
    hasLessons: true,
    visibility: 'PRIVATE',
    createdAt: '2026-11-24T10:00:00Z',
    lastSyncedAt: '2026-11-24T10:00:00Z',
    lessons: [
      lessonFixture(),
      lessonFixture({
        id: 'l2',
        position: 1,
        title: 'Second lesson',
        videoId: 'stubVideo002',
        durationSeconds: 140,
        youtubeUrl: 'https://www.youtube.com/watch?v=stubVideo002',
      }),
      lessonFixture({
        id: 'l3',
        position: 2,
        title: 'Third lesson',
        videoId: 'stubVideo003',
        durationSeconds: 65,
        youtubeUrl: 'https://www.youtube.com/watch?v=stubVideo003',
      }),
    ],
    ...overrides,
  }
}
