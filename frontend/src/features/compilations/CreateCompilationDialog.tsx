import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { ApiError } from '@/shared/api/client'
import { useCreateCompilation } from './api'

const createSchema = z.object({
  title: z.string().trim().min(1, 'Give the compilation a title'),
})

type CreateValues = z.infer<typeof createSchema>

type CreateCompilationDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Creates a compilation from a title, mapping a validation failure back to the field. */
export function CreateCompilationDialog({
  open,
  onOpenChange,
}: CreateCompilationDialogProps) {
  const createCompilation = useCreateCompilation()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { title: '' },
  })

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  async function onSubmit(values: CreateValues) {
    try {
      await createCompilation.mutateAsync(values.title.trim())
      toast.success('Compilation created')
      handleOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setError('title', {
          message: error.detail ?? 'That title is invalid.',
        })
        return
      }
      toast.error("Couldn't create the compilation. Try again.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New compilation</DialogTitle>
          <DialogDescription>
            Group several of your courses into one ordered bundle.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="compilation-title">Title</Label>
            <Input
              id="compilation-title"
              autoComplete="off"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? 'compilation-title-error' : undefined
              }
              {...register('title')}
            />
            {errors.title && (
              <p
                id="compilation-title-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.title.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
              {isSubmitting ? 'Creating…' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
