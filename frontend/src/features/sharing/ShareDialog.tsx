import { Copy, Link2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDate } from '@/features/courses/format'
import { ApiError } from '@/shared/api/client'
import {
  useCreateShare,
  useRevokeShare,
  useShares,
  useUpdateResourceVisibility,
} from './api'
import type { Share, ShareResourceType, ShareVisibility } from './types'

type ShareDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  resourceType: ShareResourceType
  resourceId: string
  title: string
  visibility: ShareVisibility
}

/**
 * Manages a resource's share links: visibility, link creation with a one-time copyable URL, and
 * revocation. Progress is never part of a shared view.
 */
export function ShareDialog({
  open,
  onOpenChange,
  resourceType,
  resourceId,
  title,
  visibility,
}: ShareDialogProps) {
  const shares = useShares(resourceType, resourceId)
  const create = useCreateShare(resourceType, resourceId)
  const revoke = useRevokeShare(resourceType, resourceId)
  const updateVisibility = useUpdateResourceVisibility(resourceType, resourceId)
  const [visibilityOverride, setVisibilityOverride] =
    useState<ShareVisibility | null>(null)
  const [createdShare, setCreatedShare] = useState<Share | null>(null)
  const [customLink, setCustomLink] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)

  const currentVisibility = visibilityOverride ?? visibility
  const absoluteUrl = createdShare?.url
    ? new URL(createdShare.url, window.location.origin).toString()
    : null

  async function changeVisibility(next: ShareVisibility) {
    if (next === currentVisibility) return
    try {
      await updateVisibility.mutateAsync(next)
      setVisibilityOverride(next)
      if (next === 'PRIVATE') setCreatedShare(null)
      toast.success(
        next === 'SHARED' ? 'Sharing turned on' : 'Sharing turned off',
      )
    } catch {
      toast.error("Couldn't update sharing. Try again.")
    }
  }

  async function createLink() {
    const trimmed = customLink.trim()
    if (trimmed && !/^[A-Za-z0-9_-]{3,32}$/.test(trimmed)) {
      setCreateError('Use 3–32 letters, numbers, “-” or “_”.')
      return
    }
    setCreateError(null)
    try {
      const share = await create.mutateAsync(trimmed || undefined)
      setCreatedShare(share)
      setCustomLink('')
      setVisibilityOverride('SHARED')
      toast.success('Share link created')
    } catch (error) {
      setCreateError(
        error instanceof ApiError
          ? error.message
          : "Couldn't create a share link. Try again.",
      )
    }
  }

  async function copyLink() {
    if (!absoluteUrl) return
    try {
      await navigator.clipboard.writeText(absoluteUrl)
      toast.success('Link copied')
    } catch {
      toast.error('Copy the link manually.')
    }
  }

  async function revokeLink(shareId: string) {
    try {
      await revoke.mutateAsync(shareId)
      if (createdShare?.id === shareId) setCreatedShare(null)
      toast.success('Share link revoked')
    } catch {
      toast.error("Couldn't revoke the link. Try again.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share “{title}”</DialogTitle>
          <DialogDescription>
            Anyone with a link can view the contents read-only. Your progress
            and account details are never shared.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label>Visibility</Label>
          <div role="group" aria-label="Visibility" className="flex gap-2">
            <Button
              type="button"
              variant={currentVisibility === 'PRIVATE' ? 'default' : 'outline'}
              aria-pressed={currentVisibility === 'PRIVATE'}
              onClick={() => changeVisibility('PRIVATE')}
              disabled={updateVisibility.isPending}
            >
              Private
            </Button>
            <Button
              type="button"
              variant={currentVisibility === 'SHARED' ? 'default' : 'outline'}
              aria-pressed={currentVisibility === 'SHARED'}
              onClick={() => changeVisibility('SHARED')}
              disabled={updateVisibility.isPending}
            >
              Shared
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Making this private revokes every link.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="custom-link">Custom link (optional)</Label>
          <Input
            id="custom-link"
            value={customLink}
            placeholder="my-study-plan"
            autoComplete="off"
            disabled={create.isPending}
            aria-invalid={createError ? true : undefined}
            aria-describedby="custom-link-help"
            onChange={(event) => setCustomLink(event.currentTarget.value)}
          />
          <p id="custom-link-help" className="text-sm text-muted-foreground">
            Letters, numbers, “-” and “_”, 3–32 characters. Leave blank for a
            random link.
          </p>
          {createError && (
            <p role="alert" className="text-sm text-destructive">
              {createError}
            </p>
          )}
        </div>

        <Button
          type="button"
          onClick={createLink}
          disabled={create.isPending}
          className="self-start"
        >
          <Link2 aria-hidden />
          Create link
        </Button>

        {absoluteUrl && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="share-link">New share link</Label>
            <div className="flex gap-2">
              <Input
                id="share-link"
                readOnly
                value={absoluteUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
              <Button type="button" variant="outline" onClick={copyLink}>
                <Copy aria-hidden />
                Copy
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Copy it now — the URL is shown only once.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <h3 className="font-medium">Active links</h3>
          {shares.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              Loading links…
            </p>
          )}
          {shares.isError && (
            <p role="alert" className="text-sm text-destructive">
              Couldn&apos;t load the links.
            </p>
          )}
          {shares.isSuccess && shares.data.length === 0 && (
            <p className="text-sm text-muted-foreground">No active links.</p>
          )}
          {shares.isSuccess && shares.data.length > 0 && (
            <ul aria-label="Active share links" className="flex flex-col gap-2">
              {shares.data.map((share) => (
                <li
                  key={share.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <span className="flex flex-col">
                    <span>Created {formatDate(share.createdAt)}</span>
                    {(share.url || share.slug) && (
                      <span className="text-muted-foreground">
                        {share.url ?? `/s/${share.slug}`}
                      </span>
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => revokeLink(share.id)}
                    disabled={revoke.isPending}
                  >
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
