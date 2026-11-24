import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AddCourseDialog } from './AddCourseDialog'
import { useCourses } from './api'
import type { Course } from './types'

/** Lists the owner's courses and opens the add dialog from the header. */
export function CourseListPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const courses = useCourses()

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Courses</h1>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus aria-hidden />
          Add course
        </Button>
      </header>

      {courses.isPending && (
        <p role="status" className="text-muted-foreground">
          Loading courses…
        </p>
      )}

      {courses.isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-destructive">
            Couldn&apos;t load your courses.
          </p>
          <Button variant="outline" onClick={() => courses.refetch()}>
            Try again
          </Button>
        </div>
      )}

      {courses.isSuccess && courses.data.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border px-6 py-10">
          <h2 className="text-xl">No courses yet</h2>
          <p className="text-muted-foreground">
            Add a YouTube playlist to start building your library.
          </p>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus aria-hidden />
            Add your first course
          </Button>
        </div>
      )}

      {courses.isSuccess && courses.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {courses.data.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}

      <AddCourseDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </section>
  )
}

function CourseCard({ course }: { course: Course }) {
  const lessonLabel = `${course.lessonCount} ${course.lessonCount === 1 ? 'lesson' : 'lessons'}`

  return (
    <Card className="h-full py-0">
      <Link
        to={`/courses/${course.id}`}
        className="flex h-full flex-col gap-4 rounded-xl p-5 transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <CardHeader className="px-0">
          <CardTitle>
            <h2 className="text-lg">{course.name}</h2>
          </CardTitle>
          <CardDescription>{course.playlistTitle}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto flex items-center justify-between px-0 text-sm text-muted-foreground">
          <span>{lessonLabel}</span>
          <span>0% complete</span>
        </CardContent>
      </Link>
    </Card>
  )
}
