import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { Course } from '@/features/courses/types'
import { ApiError } from '@/shared/api/client'
import {
  useAddCompilationCourse,
  useRemoveCompilationCourse,
  useReorderCompilationCourses,
} from './api'
import type { Compilation, CompilationCourse } from './types'

type CompilationMembersProps = {
  compilation: Compilation
  courses: Course[]
}

/** Manages a compilation's ordered members: add, remove, and arrow reorder. */
export function CompilationMembers({
  compilation,
  courses,
}: CompilationMembersProps) {
  const addCourse = useAddCompilationCourse(compilation.id)
  const removeCourse = useRemoveCompilationCourse(compilation.id)
  const reorder = useReorderCompilationCourses(compilation.id)
  const [selectedCourseId, setSelectedCourseId] = useState('')

  const memberIds = new Set(
    compilation.courses.map((member) => member.courseId),
  )
  const available = courses.filter((course) => !memberIds.has(course.id))
  const busy =
    addCourse.isPending || removeCourse.isPending || reorder.isPending

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    if (!selectedCourseId) return
    try {
      await addCourse.mutateAsync(selectedCourseId)
      setSelectedCourseId('')
      toast.success('Course added')
    } catch (error) {
      toast.error(compilationFailure(error))
    }
  }

  async function handleRemove(courseId: string) {
    try {
      await removeCourse.mutateAsync(courseId)
      toast.success('Course removed')
    } catch (error) {
      toast.error(compilationFailure(error))
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= compilation.courses.length) return
    const order = compilation.courses.map((member) => member.courseId)
    ;[order[index], order[target]] = [order[target], order[index]]
    try {
      await reorder.mutateAsync(order)
    } catch (error) {
      toast.error(compilationFailure(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Courses" className="flex flex-col gap-3">
        <h2 className="font-heading text-lg">Courses</h2>

        {compilation.courses.length === 0 ? (
          <p className="text-muted-foreground">
            No courses yet. Add one of your courses below.
          </p>
        ) : (
          <ol
            aria-label="Compilation courses"
            className="flex flex-col divide-y divide-border rounded-xl border border-border"
          >
            {compilation.courses.map((member, index) => (
              <MemberRow
                key={member.courseId}
                member={member}
                index={index}
                last={index === compilation.courses.length - 1}
                busy={busy}
                onMove={handleMove}
                onRemove={handleRemove}
              />
            ))}
          </ol>
        )}
      </section>

      <form
        aria-label="Add course"
        className="flex flex-wrap items-end gap-3"
        onSubmit={handleAdd}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="add-compilation-course">Add a course</Label>
          <select
            id="add-compilation-course"
            value={selectedCourseId}
            onChange={(event) => setSelectedCourseId(event.target.value)}
            className="h-9 min-w-56 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">Select a course…</option>
            {available.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={busy || !selectedCourseId}>
          Add course
        </Button>
        {available.length === 0 && (
          <p className="text-sm text-muted-foreground">
            All your courses are already in this compilation.
          </p>
        )}
      </form>
    </div>
  )
}

type MemberRowProps = {
  member: CompilationCourse
  index: number
  last: boolean
  busy: boolean
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (courseId: string) => void
}

function MemberRow({
  member,
  index,
  last,
  busy,
  onMove,
  onRemove,
}: MemberRowProps) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <span className="w-6 text-sm tabular-nums text-muted-foreground">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <Link
          to={`/courses/${member.courseId}`}
          className="block truncate font-medium underline-offset-4 hover:underline"
        >
          {member.name}
        </Link>
        <p className="text-xs text-muted-foreground">
          {member.totalLessons === 0
            ? 'No lessons'
            : `${member.completedLessons}/${member.totalLessons} lessons`}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Move ${member.name} up`}
        disabled={busy || index === 0}
        onClick={() => onMove(index, -1)}
      >
        <ArrowUp aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Move ${member.name} down`}
        disabled={busy || last}
        onClick={() => onMove(index, 1)}
      >
        <ArrowDown aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Remove ${member.name}`}
        disabled={busy}
        onClick={() => onRemove(member.courseId)}
      >
        <Trash2 aria-hidden />
      </Button>
    </li>
  )
}

function compilationFailure(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'That course is already in the compilation.'
  }
  if (error instanceof ApiError && error.status === 404) {
    return 'That course is no longer available.'
  }
  return "Couldn't update the compilation. Try again."
}
