import { computed, onUnmounted, ref } from 'vue'

import { getAccessToken } from '@/api/tokens'
import { useNotificationsApi } from '@/composables/Requests'
import type { AppNotification, NotificationPreferences } from '@/types'

export const useNotifications = () => {
  const api = useNotificationsApi()
  const notes = ref<AppNotification[]>([])
  const preferences = ref<NotificationPreferences | null>(null)
  const loading = ref(false)
  const error = ref('')
  let timer: ReturnType<typeof setInterval> | null = null

  const unreadCount = computed(() => notes.value.length)

  const load = async () => {
    if (!getAccessToken()) return
    loading.value = true
    error.value = ''
    try {
      notes.value = await api.listUnread()
    } catch {
      error.value = 'Не удалось загрузить уведомления'
    } finally {
      loading.value = false
    }
  }

  const markRead = async (id: string) => {
    const updated = await api.markRead(id)
    notes.value = notes.value.filter((item) => item.id !== updated.id)
  }

  const loadPreferences = async () => {
    loading.value = true
    error.value = ''
    try {
      preferences.value = await api.getPreferences()
    } catch {
      error.value = 'Не удалось загрузить настройки уведомлений'
    } finally {
      loading.value = false
    }
  }

  const savePreferences = async (body: NotificationPreferences) => {
    preferences.value = await api.savePreferences(body)
    return preferences.value
  }

  const startPolling = () => {
    void load()
    timer = setInterval(() => void load(), 30000)
  }

  onUnmounted(() => {
    if (timer) clearInterval(timer)
  })

  return {
    notes,
    preferences,
    unreadCount,
    loading,
    error,
    load,
    markRead,
    loadPreferences,
    savePreferences,
    startPolling,
  }
}
