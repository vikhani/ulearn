import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import { getAuth, updatePassword } from '@/shared/auth/store'

export type Account = {
  id: string
  username: string
  displayName: string | null
}

export const accountQueryKey = ['account'] as const

/** Loads the authenticated account profile. */
export function useAccount() {
  return useQuery({
    queryKey: accountQueryKey,
    queryFn: () => api.get<Account>('/api/account'),
  })
}

/** Updates the display name and keeps the cached profile in sync. */
export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (displayName: string | null) =>
      api.patch<Account>('/api/account', { displayName }),
    onSuccess: (account) => {
      queryClient.setQueryData(accountQueryKey, account)
    },
  })
}

export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
}

/**
 * Changes the password, then refreshes the stored Basic credentials. The refresh is best-effort so
 * a missing session cannot turn an already-applied server change into a reported failure.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      await api.put<void>('/api/account/password', input)
      if (getAuth()) {
        updatePassword(input.newPassword)
      }
    },
  })
}
