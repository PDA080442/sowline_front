import type { ApiUuid, QueueReport, SlaReport } from '@/types'

import { useApi } from './useApi'

/** SLA and queue endpoints from sowline_back EP9. */
export function useOpsApi() {
  const api = useApi('/api/workspaces')

  return {
    getSla: (workspaceId: ApiUuid, windowDays: number) =>
      api.get<SlaReport>(`/${workspaceId}/sla/`, { params: { window_days: windowDays } }),
    getQueues: (workspaceId: ApiUuid) => api.get<QueueReport>(`/${workspaceId}/ops/queues/`),
  }
}
