import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/shared/api/client'
import { useDeleteGoal, useSetGoal } from './api'
import { todayIso } from './format'
import type { Goal } from './types'

const goalSchema = z
  .object({
    targetType: z.enum(['DATE', 'PERCENT']),
    targetDate: z.string(),
    targetPercent: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.targetType === 'DATE') {
      if (!values.targetDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['targetDate'],
          message: 'Pick a target date',
        })
      } else if (values.targetDate < todayIso()) {
        ctx.addIssue({
          code: 'custom',
          path: ['targetDate'],
          message: 'The target date must not be in the past',
        })
      }
      return
    }

    if (values.targetPercent.trim() === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['targetPercent'],
        message: 'Enter a target percentage',
      })
      return
    }
    const percent = Number(values.targetPercent)
    if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetPercent'],
        message: 'The target percentage must be between 0 and 100',
      })
    }
  })

type GoalValues = z.infer<typeof goalSchema>

type GoalFormProps = {
  courseId: string
  goal: Goal | null
}

/** Sets or replaces the course's single goal, expressed as a target date or a percentage. */
export function GoalForm({ courseId, goal }: GoalFormProps) {
  const setGoal = useSetGoal(courseId)
  const deleteGoal = useDeleteGoal(courseId)
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GoalValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: goalDefaults(goal),
  })

  const targetType = useWatch({ control, name: 'targetType' })

  async function onSubmit(values: GoalValues) {
    try {
      const saved = await setGoal.mutateAsync(
        values.targetType === 'DATE'
          ? { targetType: 'DATE', targetDate: values.targetDate }
          : {
              targetType: 'PERCENT',
              targetPercent: Number(values.targetPercent),
            },
      )
      reset(goalDefaults(saved))
      toast.success(goal ? 'Goal updated' : 'Goal saved')
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setError('root', { message: error.detail ?? 'That goal is invalid.' })
        return
      }
      toast.error("Couldn't save the goal. Try again.")
    }
  }

  async function handleDelete() {
    try {
      await deleteGoal.mutateAsync()
      reset(goalDefaults(null))
      toast.success('Goal removed')
    } catch {
      toast.error("Couldn't remove the goal. Try again.")
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Goal type</legend>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" value="DATE" {...register('targetType')} />
            By date
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" value="PERCENT" {...register('targetType')} />
            By percentage
          </label>
        </div>
      </fieldset>

      {targetType === 'DATE' ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="goal-target-date">Target date</Label>
          <Input
            id="goal-target-date"
            type="date"
            min={todayIso()}
            aria-invalid={Boolean(errors.targetDate)}
            aria-describedby={
              errors.targetDate ? 'goal-target-date-error' : undefined
            }
            {...register('targetDate')}
          />
          {errors.targetDate && (
            <p
              id="goal-target-date-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.targetDate.message}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="goal-target-percent">Target percentage</Label>
          <Input
            id="goal-target-percent"
            type="number"
            min={0}
            max={100}
            step={1}
            aria-invalid={Boolean(errors.targetPercent)}
            aria-describedby={
              errors.targetPercent ? 'goal-target-percent-error' : undefined
            }
            {...register('targetPercent')}
          />
          {errors.targetPercent && (
            <p
              id="goal-target-percent-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {errors.targetPercent.message}
            </p>
          )}
        </div>
      )}

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? 'Saving…' : goal ? 'Save changes' : 'Save goal'}
        </Button>
        {goal && (
          <Button
            type="button"
            variant="outline"
            onClick={handleDelete}
            disabled={deleteGoal.isPending}
          >
            Remove goal
          </Button>
        )}
      </div>
    </form>
  )
}

function goalDefaults(goal: Goal | null): GoalValues {
  if (goal?.targetType === 'PERCENT') {
    return {
      targetType: 'PERCENT',
      targetDate: '',
      targetPercent: goal.targetPercent?.toString() ?? '',
    }
  }
  return {
    targetType: goal?.targetType ?? 'DATE',
    targetDate: goal?.targetDate ?? '',
    targetPercent: '',
  }
}
