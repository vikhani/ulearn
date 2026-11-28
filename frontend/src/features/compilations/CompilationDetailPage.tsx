import { type FormEvent, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCourses } from '@/features/courses/api'
import { ShareButton } from '@/features/sharing/ShareButton'
import { ApiError } from '@/shared/api/client'
import {
  useCompilation,
  useDeleteCompilation,
  useUpdateCompilation,
} from './api'
import { CompilationMembers } from './CompilationMembers'
import { CompilationProgressPanel } from './CompilationProgressPanel'
import type { Compilation } from './types'

/** Shows one owned compilation: rename, members, weighted progress, and delete. */
export function CompilationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const compilation = useCompilation(id)
  const courses = useCourses()

  if (compilation.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading compilation…
      </p>
    )
  }

  if (compilation.isError) {
    if (
      compilation.error instanceof ApiError &&
      compilation.error.status === 404
    ) {
      return <CompilationNotFound />
    }
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-destructive">
          Couldn&apos;t load this compilation.
        </p>
        <Button variant="outline" onClick={() => compilation.refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link
          to="/compilations"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to compilations
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl">{compilation.data.title}</h1>
          <ShareButton
            resourceType="COMPILATION"
            resourceId={compilation.data.id}
            title={compilation.data.title}
            visibility={compilation.data.visibility}
          />
        </div>
      </div>

      <CompilationSettings compilation={compilation.data} />
      <CompilationProgressPanel progress={compilation.data.progress} />
      <CompilationMembers
        compilation={compilation.data}
        courses={courses.data ?? []}
      />
    </section>
  )
}

function CompilationSettings({ compilation }: { compilation: Compilation }) {
  const update = useUpdateCompilation(compilation.id)
  const remove = useDeleteCompilation()
  const navigate = useNavigate()
  const [title, setTitle] = useState(compilation.title)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const unchanged = title.trim() === compilation.title

  async function saveTitle(event: FormEvent) {
    event.preventDefault()
    if (unchanged) return
    setError(null)
    try {
      await update.mutateAsync({ title: title.trim() })
      toast.success('Compilation renamed')
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        setError(caught.detail ?? 'That title is invalid.')
        return
      }
      toast.error("Couldn't rename the compilation. Try again.")
    }
  }

  async function handleDelete() {
    try {
      await remove.mutateAsync(compilation.id)
      toast.success('Compilation deleted')
      navigate('/compilations')
    } catch {
      toast.error("Couldn't delete the compilation. Try again.")
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex flex-wrap items-end gap-3"
        noValidate
        onSubmit={saveTitle}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Label htmlFor="compilation-title">Title</Label>
          <Input
            id="compilation-title"
            value={title}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'compilation-title-error' : undefined}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={update.isPending || unchanged}>
          Save
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={() => setConfirmOpen(true)}
        >
          Delete compilation
        </Button>
      </form>
      {error && (
        <p
          id="compilation-title-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete compilation?</DialogTitle>
            <DialogDescription>
              This removes “{compilation.title}”. Its courses stay in your
              library.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={remove.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CompilationNotFound() {
  return (
    <section className="flex flex-col items-start gap-3">
      <h1 className="text-2xl">Compilation not found</h1>
      <p className="text-muted-foreground">
        This compilation does not exist or is not in your library.
      </p>
      <Button asChild variant="outline">
        <Link to="/compilations">Back to compilations</Link>
      </Button>
    </section>
  )
}
