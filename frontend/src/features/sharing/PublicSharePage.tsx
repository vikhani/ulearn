import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { usePublicShare } from './api'
import { PublicLessonList } from './PublicLessonList'
import type { PublicCompilation, PublicCourse } from './types'

/** The anonymous, read-only view behind a share link. It renders no progress and no imports. */
export function PublicSharePage() {
  const { token } = useParams<{ token: string }>()
  const share = usePublicShare(token)

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <span className="font-heading text-lg font-semibold">ulearn</span>
          <Button asChild variant="outline">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        {share.isPending && (
          <p role="status" className="text-muted-foreground">
            Loading shared contents…
          </p>
        )}
        {share.isError && <ShareNotFound />}
        {share.isSuccess && (
          <SharedContents
            resourceType={share.data.resourceType}
            course={share.data.course}
            compilation={share.data.compilation}
          />
        )}
      </main>
    </div>
  )
}

type SharedContentsProps = {
  resourceType: 'COURSE' | 'COMPILATION'
  course: PublicCourse | null
  compilation: PublicCompilation | null
}

function SharedContents({
  resourceType,
  course,
  compilation,
}: SharedContentsProps) {
  const title = resourceType === 'COURSE' ? course?.name : compilation?.title
  if (!title) return <ShareNotFound />

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          {resourceType === 'COURSE' ? 'Shared course' : 'Shared compilation'}
        </p>
        <h1 className="text-2xl">{title}</h1>
      </div>

      {resourceType === 'COURSE' && course && (
        <div className="flex flex-col gap-3">
          <p className="text-muted-foreground">{course.playlistTitle}</p>
          <PublicLessonList label="Shared lessons" lessons={course.lessons} />
        </div>
      )}

      {resourceType === 'COMPILATION' && compilation && (
        <div className="flex flex-col gap-6">
          {compilation.courses.length === 0 && (
            <p className="text-muted-foreground">
              This compilation has no courses yet.
            </p>
          )}
          {compilation.courses.map((member) => (
            <section
              key={`${member.position}-${member.name}`}
              className="flex flex-col gap-2"
            >
              <h2 className="text-xl">{member.name}</h2>
              <p className="text-sm text-muted-foreground">
                {member.lessonCount}{' '}
                {member.lessonCount === 1 ? 'lesson' : 'lessons'}
              </p>
              <PublicLessonList
                label={`${member.name} lessons`}
                lessons={member.lessons}
              />
            </section>
          ))}
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        Read-only view. Progress is not shared, and there is nothing to import.
      </p>
    </section>
  )
}

function ShareNotFound() {
  return (
    <section className="flex flex-col items-start gap-3">
      <h1 className="text-2xl">This link isn&apos;t available</h1>
      <p className="text-muted-foreground">
        The share link is invalid, was revoked, or its resource is private.
      </p>
      <Button asChild variant="outline">
        <Link to="/login">Sign in to ulearn</Link>
      </Button>
    </section>
  )
}
