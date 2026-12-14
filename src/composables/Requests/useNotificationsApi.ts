import type { ApiUuid, AppNotification } from '@/types'

import { useApi } from './useApi'

export function useNotificationsApi() {
  const api = useApi('/api')

  return {
    listUnread: () => api.get<AppNotification[]>('/notifications/'),
    markRead: (id: ApiUuid) => api.post<AppNotification>(`/notifications/${id}/read/`),
  }
}
