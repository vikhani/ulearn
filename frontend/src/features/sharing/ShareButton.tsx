import { Share2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ShareDialog } from './ShareDialog'
import type { ShareResourceType, ShareVisibility } from './types'

type ShareButtonProps = {
  resourceType: ShareResourceType
  resourceId: string
  title: string
  visibility: ShareVisibility
}

/** Opens the share dialog for a course or compilation. */
export function ShareButton({
  resourceType,
  resourceId,
  title,
  visibility,
}: ShareButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Share2 aria-hidden />
        Share
      </Button>
      <ShareDialog
        open={open}
        onOpenChange={setOpen}
        resourceType={resourceType}
        resourceId={resourceId}
        title={title}
        visibility={visibility}
      />
    </>
  )
}
