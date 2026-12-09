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
import { usePreferences } from '@/features/preferences/api'
import { useAddCourse } from './api'
import { addCourseFailure, INVALID_PLAYLIST_URL, isPlaylistUrl } from './errors'

const addCourseSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Paste a YouTube playlist URL')
    .refine(isPlaylistUrl, INVALID_PLAYLIST_URL),
})

type AddCourseValues = z.infer<typeof addCourseSchema>

type AddCourseDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Adds a course from a playlist URL, mapping server failures to the FLOW-2 messages. */
export function AddCourseDialog({ open, onOpenChange }: AddCourseDialogProps) {
  const addCourse = useAddCourse()
  const preferences = usePreferences()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AddCourseValues>({
    resolver: zodResolver(addCourseSchema),
    defaultValues: { url: '' },
  })

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  async function onSubmit(values: AddCourseValues) {
    try {
      await addCourse.mutateAsync({
        url: values.url.trim(),
        visibility: preferences.data?.defaultCourseVisibility,
      })
      toast.success('Course added')
      handleOpenChange(false)
    } catch (error) {
      const failure = addCourseFailure(error)
      if (failure.kind === 'field') {
        setError('url', { message: failure.message })
        return
      }
      toast.error(failure.message)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add course</DialogTitle>
          <DialogDescription>
            Paste a YouTube playlist URL to turn it into a course.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="playlist-url">Playlist URL</Label>
            <Input
              id="playlist-url"
              placeholder="https://www.youtube.com/playlist?list=…"
              autoComplete="off"
              aria-invalid={Boolean(errors.url)}
              aria-describedby={errors.url ? 'playlist-url-error' : undefined}
              {...register('url')}
            />
            {errors.url && (
              <p
                id="playlist-url-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.url.message}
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
              {isSubmitting ? 'Adding…' : 'Add'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
