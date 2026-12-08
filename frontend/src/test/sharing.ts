import type {
  PublicCompilation,
  PublicCourse,
  PublicShare,
  Share,
} from '@/features/sharing/types'

export function shareFixture(overrides: Partial<Share> = {}): Share {
  return {
    id: 's1',
    resourceType: 'COURSE',
    resourceId: 'c1',
    url: null,
    slug: null,
    createdAt: '2026-11-24T10:00:00Z',
    ...overrides,
  }
}

export function publicLessonFixture(overrides = {}) {
  return {
    position: 0,
    title: 'First lesson',
    durationSeconds: 95,
    available: true,
    youtubeUrl: 'https://www.youtube.com/watch?v=stubVideo001',
    ...overrides,
  }
}

export function publicCourseFixture(
  overrides: Partial<PublicCourse> = {},
): PublicCourse {
  return {
    name: 'Stub Study Playlist',
    playlistTitle: 'Stub Study Playlist',
    lessons: [
      publicLessonFixture(),
      publicLessonFixture({
        position: 1,
        title: 'Second lesson',
        durationSeconds: 140,
        youtubeUrl: 'https://www.youtube.com/watch?v=stubVideo002',
      }),
    ],
    ...overrides,
  }
}

export function publicCompilationFixture(
  overrides: Partial<PublicCompilation> = {},
): PublicCompilation {
  return {
    title: 'Study bundle',
    courses: [
      {
        name: 'Stub Study Playlist',
        position: 0,
        lessonCount: 2,
        lessons: publicCourseFixture().lessons,
      },
    ],
    ...overrides,
  }
}

export function publicShareFixture(
  overrides: Partial<PublicShare> = {},
): PublicShare {
  return {
    resourceType: 'COURSE',
    course: publicCourseFixture(),
    compilation: null,
    ...overrides,
  }
}
