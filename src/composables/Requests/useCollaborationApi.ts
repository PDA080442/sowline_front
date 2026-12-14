import type { ApiUuid, DiscussionComment, EditLock } from '@/types'

import { useApi } from './useApi'

export function useCollaborationApi() {
  const api = useApi('/api/workspaces')

  return {
    listComments: (workspaceId: ApiUuid, targetType: string, targetId: ApiUuid) =>
      api.get<DiscussionComment[]>(`/${workspaceId}/comments/`, {
        params: { target_type: targetType, target_id: targetId },
      }),

    createComment: (workspaceId: ApiUuid, body: { target_type: string; target_id: string; body: string }) =>
      api.post<DiscussionComment>(`/${workspaceId}/comments/`, body),

    acquireLock: (
      workspaceId: ApiUuid,
      body: { target_type: string; target_id: string; ttl_seconds?: number },
    ) => api.post<EditLock>(`/${workspaceId}/locks/`, body),

    releaseLock: (workspaceId: ApiUuid, body: { target_type: string; target_id: string }) =>
      api.delete<void>(`/${workspaceId}/locks/`, { data: body }),
  }
}
