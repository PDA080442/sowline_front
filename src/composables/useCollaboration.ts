import { onUnmounted, ref } from 'vue'

import { isApiRequestError } from '@/api/client'
import { useCollaborationApi } from '@/composables/Requests'
import { useAppNotify } from '@/composables/useAppNotify'
import { useWorkspaceStore } from '@/stores/workspace'
import type { DiscussionComment } from '@/types'
import { applyApiError } from '@/utils/apiErrors'

export const useDiscussion = (targetType: string, targetId: () => string) => {
  const workspaceStore = useWorkspaceStore()
  const api = useCollaborationApi()
  const { showError } = useAppNotify()
  const comments = ref<DiscussionComment[]>([])
  const loading = ref(false)
  const error = ref('')

  const load = async () => {
    const workspaceId = workspaceStore.currentWorkspaceId
    const id = targetId()
    if (!workspaceId || !id) return
    loading.value = true
    error.value = ''
    try {
      comments.value = await api.listComments(workspaceId, targetType, id)
    } catch (err) {
      applyApiError(err, (message) => {
        error.value = message
      }, () => undefined, 'Не удалось загрузить комментарии')
    } finally {
      loading.value = false
    }
  }

  const add = async (body: string) => {
    const workspaceId = workspaceStore.currentWorkspaceId
    const id = targetId()
    if (!workspaceId || !id || !body.trim()) return
    try {
      const created = await api.createComment(workspaceId, { target_type: targetType, target_id: id, body: body.trim() })
      comments.value = [...comments.value, created]
    } catch (err) {
      if (isApiRequestError(err)) showError(err.body.message)
      else showError('Не удалось отправить комментарий')
    }
  }

  return { comments, loading, error, load, add }
}

export const useEditLock = (targetType: 'template' | 'import_job', targetId: () => string) => {
  const workspaceStore = useWorkspaceStore()
  const api = useCollaborationApi()
  const held = ref(false)
  const lockedById = ref('')

  const acquire = async () => {
    const workspaceId = workspaceStore.currentWorkspaceId
    const id = targetId()
    if (!workspaceId || !id || !workspaceStore.canManageSources) return
    try {
      await api.acquireLock(workspaceId, { target_type: targetType, target_id: id, ttl_seconds: 300 })
      held.value = true
      lockedById.value = ''
    } catch (err) {
      held.value = false
      if (isApiRequestError(err) && err.body.code === 'LOCKED') {
        lockedById.value = err.body.fieldErrors.locked_by_id?.[0] ?? ''
      }
    }
  }

  const release = async () => {
    const workspaceId = workspaceStore.currentWorkspaceId
    const id = targetId()
    if (!held.value || !workspaceId || !id) return
    held.value = false
    try {
      await api.releaseLock(workspaceId, { target_type: targetType, target_id: id })
    } catch {
      held.value = true
    }
  }

  onUnmounted(() => {
    void release()
  })

  return { held, lockedById, acquire, release }
}
