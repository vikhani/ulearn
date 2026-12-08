import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  PublicShare,
  Share,
  ShareResourceType,
  ShareVisibility,
} from './types'

function resourcePath(type: ShareResourceType, resourceId: string) {
  const collection = type === 'COURSE' ? 'courses' : 'compilations'
  return `/api/${collection}/${resourceId}`
}

/** Query key for one resource's active share links. */
export function sharesQueryKey(type: ShareResourceType, resourceId: string) {
  return ['shares', type, resourceId] as const
}

/** Loads the active share links for an owned resource, newest first. */
export function useShares(type: ShareResourceType, resourceId: string) {
  return useQuery({
    queryKey: sharesQueryKey(type, resourceId),
    queryFn: () => api.get<Share[]>(`${resourcePath(type, resourceId)}/shares`),
  })
}

/** Creates a share link, optionally with an owner-chosen slug; the URL is shown only at creation. */
export function useCreateShare(type: ShareResourceType, resourceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (link?: string) =>
      api.post<Share>(`${resourcePath(type, resourceId)}/shares`, { link }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: sharesQueryKey(type, resourceId),
      }),
  })
}

/** Revokes one share link, after which it no longer resolves. */
export function useRevokeShare(type: ShareResourceType, resourceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (shareId: string) => api.delete<void>(`/api/shares/${shareId}`),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: sharesQueryKey(type, resourceId),
      }),
  })
}

/** Sets a resource private or shared; private revokes every link server-side. */
export function useUpdateResourceVisibility(
  type: ShareResourceType,
  resourceId: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (visibility: ShareVisibility) =>
      api.patch(`${resourcePath(type, resourceId)}`, { visibility }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [type === 'COURSE' ? 'courses' : 'compilations'],
      })
      // Going private revokes every link server-side, so refresh the active-link list too.
      await queryClient.invalidateQueries({
        queryKey: sharesQueryKey(type, resourceId),
      })
    },
  })
}

/** Resolves a share token to read-only contents; no authentication is required. */
export function usePublicShare(token: string | undefined) {
  return useQuery({
    queryKey: ['public-share', token],
    queryFn: () => api.get<PublicShare>(`/api/public/shares/${token}`),
    enabled: Boolean(token),
    retry: false,
  })
}
