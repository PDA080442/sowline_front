import { ref } from 'vue'

import { useOpsApi } from '@/composables/Requests'
import type { QueueReport, SlaReport } from '@/types'

export function useOps() {
  const api = useOpsApi()
  const report = ref<SlaReport | null>(null)
  const queues = ref<QueueReport | null>(null)
  const loading = ref(false)
  const error = ref('')

  const load = async (workspaceId: string, windowDays: number) => {
    loading.value = true
    error.value = ''
    try {
      const [sla, ops] = await Promise.all([
        api.getSla(workspaceId, windowDays),
        api.getQueues(workspaceId),
      ])
      report.value = sla
      queues.value = ops
    } catch {
      error.value = 'Не удалось загрузить SLA и очереди'
    } finally {
      loading.value = false
    }
  }

  return { report, queues, loading, error, load }
}
