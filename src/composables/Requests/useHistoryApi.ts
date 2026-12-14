import type { ApiUuid, AuditLogEntry, ImportHistoryItem } from '@/types'

import { useApi } from './useApi'

export function useHistoryApi() {
  const api = useApi('/api/workspaces')

  return {
    listHistory: (
      workspaceId: ApiUuid,
      params?: { kind?: string; status?: string; template_id?: string; actor_id?: string },
    ) => api.get<ImportHistoryItem[]>(`/${workspaceId}/import-history/`, { params }),

    listAudit: (workspaceId: ApiUuid, params?: { action?: string; entity_type?: string }) =>
      api.get<AuditLogEntry[]>(`/${workspaceId}/audit-logs/`, { params }),
  }
}
