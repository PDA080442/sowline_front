import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { isApiRequestError } from '@/api/client'
import { useHistoryApi } from '@/composables/Requests'
import { useWorkspaceStore } from '@/stores/workspace'
import type { AuditLogEntry, ImportHistoryItem } from '@/types'
import { applyApiError } from '@/utils/apiErrors'

export const useHistory = () => {
  const router = useRouter()
  const workspaceStore = useWorkspaceStore()
  const historyApi = useHistoryApi()
  const runs = ref<ImportHistoryItem[]>([])
  const audit = ref<AuditLogEntry[]>([])
  const loading = ref(false)
  const error = ref('')

  const workspaceId = () => workspaceStore.currentWorkspaceId

  const fail = (err: unknown, fallback: string) => {
    if (isApiRequestError(err) && (err.status === 404 || err.body.code === 'NOT_FOUND')) {
      router.push('/forbidden')
      return
    }
    applyApiError(err, (message) => {
      error.value = message
    }, () => undefined, fallback)
  }

  const handleFetchHistory = async (params?: { kind?: string; status?: string; template_id?: string; actor_id?: string }) => {
    const id = workspaceId()
    if (!id) {
      error.value = 'Выберите workspace'
      return
    }
    error.value = ''
    loading.value = true
    try {
      runs.value = await historyApi.listHistory(id, params)
    } catch (err) {
      fail(err, 'Не удалось загрузить историю')
    } finally {
      loading.value = false
    }
  }

  const handleFetchAudit = async (params?: { action?: string; entity_type?: string }) => {
    const id = workspaceId()
    if (!id) {
      error.value = 'Выберите workspace'
      return
    }
    error.value = ''
    loading.value = true
    try {
      audit.value = await historyApi.listAudit(id, params)
    } catch (err) {
      fail(err, 'Не удалось загрузить аудит')
    } finally {
      loading.value = false
    }
  }

  return { runs, audit, loading, error, handleFetchHistory, handleFetchAudit }
}
