import type { ApiUuid, AppNotification, NotificationPreferences } from '@/types'

import { useApi } from './useApi'

export function useNotificationsApi() {
  const api = useApi('/api')

  return {
    listUnread: () => api.get<AppNotification[]>('/notifications/'),
    markRead: (id: ApiUuid) => api.post<AppNotification>(`/notifications/${id}/read/`),
    getPreferences: () => api.get<NotificationPreferences>('/notification-preferences/'),
    savePreferences: (body: NotificationPreferences) =>
      api.put<NotificationPreferences>('/notification-preferences/', body),
  }
}
