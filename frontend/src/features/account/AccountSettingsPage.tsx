import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/shared/api/client'
import { signOut } from '@/shared/auth/store'
import { useAccount, useChangePassword, useUpdateProfile } from './api'

const DISPLAY_NAME_MAX_LENGTH = 100
const PASSWORD_MIN_LENGTH = 8

const profileSchema = z.object({
  displayName: z.string().max(DISPLAY_NAME_MAX_LENGTH, 'Display name is too long'),
})

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `New password must be at least ${PASSWORD_MIN_LENGTH} characters`),
    confirmPassword: z.string().min(1, 'Confirm the new password'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  })

type ProfileValues = z.infer<typeof profileSchema>
type PasswordValues = z.infer<typeof passwordSchema>

/** Lets the authenticated user manage their profile and password. */
export function AccountSettingsPage() {
  const navigate = useNavigate()
  const account = useAccount()
  const updateProfile = useUpdateProfile()
  const changePassword = useChangePassword()

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: '' },
  })
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  useEffect(() => {
    if (account.data) {
      profileForm.reset({ displayName: account.data.displayName ?? '' })
    }
  }, [account.data, profileForm])

  async function onSaveProfile(values: ProfileValues) {
    const displayName = values.displayName.trim()
    try {
      await updateProfile.mutateAsync(displayName === '' ? null : displayName)
      toast.success('Profile saved')
    } catch {
      toast.error("Couldn't save your profile. Try again.")
    }
  }

  async function onChangePassword(values: PasswordValues) {
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      passwordForm.reset()
      toast.success('Password changed')
    } catch (error) {
      const message =
        error instanceof ApiError ? error.detail ?? error.message : "Couldn't change the password. Try again."
      passwordForm.setError('root', { message })
    }
  }

  function handleSignOut() {
    signOut()
    navigate('/login', { replace: true })
  }

  if (account.isPending) {
    return (
      <section className="flex flex-col gap-6">
        <h1 className="text-2xl">Account settings</h1>
        <p role="status" className="text-muted-foreground">
          Loading account…
        </p>
      </section>
    )
  }

  if (account.isError || !account.data) {
    return (
      <section className="flex flex-col gap-6">
        <h1 className="text-2xl">Account settings</h1>
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-destructive">
            Couldn&apos;t load your account.
          </p>
          <Button variant="outline" onClick={() => account.refetch()}>
            Try again
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Account settings</h1>
        <Button variant="outline" onClick={handleSignOut}>
          Log out
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-lg">Profile</h2>
          </CardTitle>
          <CardDescription>How your account appears in ulearn.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="username">Username</Label>
              <Input id="username" value={account.data.username} readOnly />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                autoComplete="name"
                aria-invalid={Boolean(profileForm.formState.errors.displayName)}
                aria-describedby={
                  profileForm.formState.errors.displayName ? 'displayName-error' : undefined
                }
                {...profileForm.register('displayName')}
              />
              {profileForm.formState.errors.displayName && (
                <p id="displayName-error" className="text-sm text-destructive">
                  {profileForm.formState.errors.displayName.message}
                </p>
              )}
            </div>

            <div>
              <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting && (
                  <Loader2 className="animate-spin" aria-hidden />
                )}
                {profileForm.formState.isSubmitting ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-lg">Change password</h2>
          </CardTitle>
          <CardDescription>Use at least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(passwordForm.formState.errors.currentPassword)}
                aria-describedby={
                  passwordForm.formState.errors.currentPassword ? 'currentPassword-error' : undefined
                }
                {...passwordForm.register('currentPassword')}
              />
              {passwordForm.formState.errors.currentPassword && (
                <p id="currentPassword-error" className="text-sm text-destructive">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(passwordForm.formState.errors.newPassword)}
                aria-describedby={
                  passwordForm.formState.errors.newPassword ? 'newPassword-error' : undefined
                }
                {...passwordForm.register('newPassword')}
              />
              {passwordForm.formState.errors.newPassword && (
                <p id="newPassword-error" className="text-sm text-destructive">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(passwordForm.formState.errors.confirmPassword)}
                aria-describedby={
                  passwordForm.formState.errors.confirmPassword ? 'confirmPassword-error' : undefined
                }
                {...passwordForm.register('confirmPassword')}
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p id="confirmPassword-error" className="text-sm text-destructive">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            {passwordForm.formState.errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {passwordForm.formState.errors.root.message}
              </p>
            )}

            <div>
              <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting && (
                  <Loader2 className="animate-spin" aria-hidden />
                )}
                {passwordForm.formState.isSubmitting ? 'Changing password…' : 'Change password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  )
}
