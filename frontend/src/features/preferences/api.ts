import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Preferences } from './types'

export const preferencesQueryKey = ['preferences'] as const

/** Loads the signed-in owner's app preferences. */
export function usePreferences() {
  return useQuery({
    queryKey: preferencesQueryKey,
    queryFn: () => api.get<Preferences>('/api/preferences'),
  })
}

/** Saves app preferences and updates the cached query so the app applies them at once. */
export function useUpdatePreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (preferences: Preferences) =>
      api.put<Preferences>('/api/preferences', preferences),
    onSuccess: (updated) => {
      queryClient.setQueryData<Preferences>(preferencesQueryKey, updated)
    },
  })
}
