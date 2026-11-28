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
import { Progress } from '@/components/ui/progress'
import { useCompilations } from './api'
import { CreateCompilationDialog } from './CreateCompilationDialog'
import { formatPercent } from './format'
import type { Compilation } from './types'

/** Lists the owner's compilations with their weighted progress and opens the create dialog. */
export function CompilationsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const compilations = useCompilations()

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Compilations</h1>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus aria-hidden />
          New compilation
        </Button>
      </header>

      {compilations.isPending && (
        <p role="status" className="text-muted-foreground">
          Loading compilations…
        </p>
      )}

      {compilations.isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-destructive">
            Couldn&apos;t load your compilations.
          </p>
          <Button variant="outline" onClick={() => compilations.refetch()}>
            Try again
          </Button>
        </div>
      )}

      {compilations.isSuccess && compilations.data.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border px-6 py-10">
          <h2 className="text-xl">No compilations yet</h2>
          <p className="text-muted-foreground">
            Group several courses into an ordered bundle and track them
            together.
          </p>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus aria-hidden />
            Create your first compilation
          </Button>
        </div>
      )}

      {compilations.isSuccess && compilations.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {compilations.data.map((compilation) => (
            <li key={compilation.id}>
              <CompilationCard compilation={compilation} />
            </li>
          ))}
        </ul>
      )}

      <CreateCompilationDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </section>
  )
}

function CompilationCard({ compilation }: { compilation: Compilation }) {
  const count = compilation.courses.length

  return (
    <Card className="h-full py-0">
      <Link
        to={`/compilations/${compilation.id}`}
        className="flex h-full flex-col gap-4 rounded-xl p-5 transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <CardHeader className="px-0">
          <CardTitle>
            <h2 className="text-lg">{compilation.title}</h2>
          </CardTitle>
          <CardDescription>
            {count} {count === 1 ? 'course' : 'courses'}
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-2 px-0 text-sm text-muted-foreground">
          <Progress
            value={compilation.progress.progressPercent ?? 0}
            aria-label={`${compilation.title} weighted progress`}
          />
          <span>
            {formatPercent(compilation.progress.progressPercent)} complete
          </span>
        </CardContent>
      </Link>
    </Card>
  )
}
