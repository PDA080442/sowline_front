<template>
  <AppLayout>
    <div class="notes-page">
      <div class="notes-page__header">
        <div>
          <h1>Уведомления</h1>
          <p>Публикация, предпросмотр, ошибки Jira, приглашения и критические сбои.</p>
        </div>
        <v-btn variant="outlined" class="text-none" to="/notifications/preferences">Настройки</v-btn>
      </div>
      <section aria-labelledby="active-jobs-title">
        <h2 id="active-jobs-title">Длинные операции</h2>
        <p v-if="activeJobs.length === 0">Сейчас нет прогонов в очереди или в работе.</p>
        <ul v-else>
          <li v-for="job in activeJobs" :key="job.id">
            <router-link :to="`/workspace/imports/${job.id}`">{{ jobLabel(job) }}</router-link>
            <span>{{ job.progress_current }} / {{ job.progress_total || '…' }}</span>
          </li>
        </ul>
      </section>
      <p v-if="error" role="alert">{{ error }}</p>
      <AppEmptyState v-else-if="!loading && notes.length === 0" title="Нет новых уведомлений" description="Когда dry-run или публикация завершатся, сообщение появится здесь." icon="mdi-bell-outline" />
      <ul v-else class="notes-page__list">
        <li v-for="note in notes" :key="note.id">
          <div>
            <strong>{{ notificationTitle(note) }}</strong>
            <span class="notes-page__kind">{{ getNotificationKindLabel(note.kind) }}</span>
            <p>{{ notificationBody(note) }}</p>
            <router-link v-if="linkFor(note)" :to="linkFor(note)!">Открыть</router-link>
          </div>
          <v-btn variant="text" class="text-none" @click="markRead(note.id)">Прочитано</v-btn>
        </li>
      </ul>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import { useImportsApi } from '@/composables/Requests'
import { useNotifications } from '@/composables/useNotifications'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { getImportLabel, getStageLabel, isJobActive } from '@/models/imports'
import { getNotificationKindLabel, notificationBody, notificationLink, notificationTitle } from '@/models/notifications'
import { useWorkspaceStore } from '@/stores/workspace'
import type { AppNotification, ImportJob } from '@/types'

const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const importsApi = useImportsApi()
const { notes, loading, error, load, markRead, startPolling } = useNotifications()
const jobs = ref<ImportJob[]>([])
const activeJobs = computed(() => jobs.value.filter((job) => isJobActive(job.status)))

const jobLabel = (job: ImportJob) => `${getImportLabel(job.kind)} · ${getImportLabel(job.status)} · ${getStageLabel(job.stage)}`

const linkFor = (note: AppNotification) => notificationLink(note)

onMounted(async () => {
  startPolling()
  await load()
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  const workspaceId = workspaceStore.currentWorkspaceId
  if (workspaceId) jobs.value = await importsApi.listJobs(workspaceId)
})
</script>

<style scoped>
.notes-page h1, .notes-page h2 { color: #1c1917; }
.notes-page p, .notes-page span { color: #78716c; }
.notes-page__list, .notes-page ul { margin: 0; padding: 0; list-style: none; }
.notes-page li { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid #f5f5f4; }
.notes-page a { color: #15803d; }
.notes-page__kind { margin-left: 8px; color: #78716c; }
.notes-page__kind::before { content: '·'; margin-right: 8px; }
</style>
