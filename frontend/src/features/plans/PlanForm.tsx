import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/shared/api/client'
import { useCreatePlan, useDeletePlan, useUpdatePlan } from './api'
import { todayIso } from './format'
import type { StudyPlan } from './types'

function planSchema(startDate: string) {
  return z
    .object({
      targetDate: z.string(),
      weeklyCommitment: z.string(),
    })
    .superRefine((values, ctx) => {
      if (!values.targetDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['targetDate'],
          message: 'Pick a target date',
        })
      } else if (values.targetDate <= startDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['targetDate'],
          message: 'The target date must be after the plan start',
        })
      }

      const commitment = Number(values.weeklyCommitment)
      if (
        values.weeklyCommitment.trim() === '' ||
        !Number.isInteger(commitment) ||
        commitment < 1
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['weeklyCommitment'],
          message: 'Enter at least one lesson per week',
        })
      }
    })
}

type PlanValues = z.infer<ReturnType<typeof planSchema>>

type PlanFormProps = {
  courseId: string
  plan: StudyPlan | null
}

/** Creates or updates the course's single study plan (target date + weekly commitment). */
export function PlanForm({ courseId, plan }: PlanFormProps) {
  const createPlan = useCreatePlan(courseId)
  const updatePlan = useUpdatePlan(courseId)
  const deletePlan = useDeletePlan(courseId)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PlanValues>({
    resolver: zodResolver(planSchema(plan?.startDate ?? todayIso())),
    defaultValues: planDefaults(plan),
  })

  async function onSubmit(values: PlanValues) {
    const input = {
      targetDate: values.targetDate,
      weeklyCommitment: Number(values.weeklyCommitment),
    }
    try {
      const saved = plan
        ? await updatePlan.mutateAsync(input)
        : await createPlan.mutateAsync(input)
      reset(planDefaults(saved))
      toast.success(plan ? 'Plan updated' : 'Plan created')
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setError('root', { message: error.detail ?? 'That plan is invalid.' })
        return
      }
      toast.error("Couldn't save the plan. Try again.")
    }
  }

  async function handleDelete() {
    try {
      await deletePlan.mutateAsync()
      reset(planDefaults(null))
      toast.success('Plan removed')
    } catch {
      toast.error("Couldn't remove the plan. Try again.")
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="plan-target-date">Target date</Label>
        <Input
          id="plan-target-date"
          type="date"
          min={plan?.startDate ?? todayIso()}
          aria-invalid={Boolean(errors.targetDate)}
          aria-describedby={
            errors.targetDate ? 'plan-target-date-error' : undefined
          }
          {...register('targetDate')}
        />
        {errors.targetDate && (
          <p
            id="plan-target-date-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {errors.targetDate.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="plan-weekly-commitment">Weekly commitment</Label>
        <Input
          id="plan-weekly-commitment"
          type="number"
          min={1}
          step={1}
          aria-invalid={Boolean(errors.weeklyCommitment)}
          aria-describedby={
            errors.weeklyCommitment ? 'plan-weekly-commitment-error' : undefined
          }
          {...register('weeklyCommitment')}
        />
        <p className="text-xs text-muted-foreground">Lessons per week</p>
        {errors.weeklyCommitment && (
          <p
            id="plan-weekly-commitment-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {errors.weeklyCommitment.message}
          </p>
        )}
      </div>

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {isSubmitting ? 'Saving…' : plan ? 'Save changes' : 'Create plan'}
        </Button>
        {plan && (
          <Button
            type="button"
            variant="outline"
            onClick={handleDelete}
            disabled={deletePlan.isPending}
          >
            Remove plan
          </Button>
        )}
      </div>
    </form>
  )
}

function planDefaults(plan: StudyPlan | null): PlanValues {
  return {
    targetDate: plan?.targetDate ?? '',
    weeklyCommitment: plan?.weeklyCommitment?.toString() ?? '1',
  }
}
