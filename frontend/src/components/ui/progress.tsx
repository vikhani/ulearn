import type * as React from 'react'
import { cn } from '@/lib/utils'

type ProgressProps = Omit<React.ComponentProps<'progress'>, 'value' | 'max'> & {
  value: number
}

/** A determinate progress bar; the value is clamped to 0–100. */
function Progress({ value, className, ...props }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <progress
      value={clamped}
      max={100}
      className={cn(
        'h-2 w-full appearance-none overflow-hidden rounded-full bg-muted',
        '[&::-moz-progress-bar]:bg-primary',
        '[&::-webkit-progress-bar]:bg-muted',
        '[&::-webkit-progress-value]:bg-primary',
        className,
      )}
      {...props}
    />
  )
}

export { Progress }
