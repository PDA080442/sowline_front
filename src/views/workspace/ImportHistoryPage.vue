<template>
  <AppLayout>
    <div class="history-page">
      <div class="history-page__header">
        <div>
          <h1>История запусков</h1>
          <p>Dry-run и публикации: кто запускал, чем закончилось и какие задачи появились в Jira.</p>
        </div>
        <v-btn variant="outlined" class="text-none" to="/workspace/audit">Журнал аудита</v-btn>
      </div>
      <form class="history-page__filters" @submit.prevent="search">
        <v-select v-model="kind" :items="kinds" item-title="title" item-value="value" label="Тип" variant="outlined" density="comfortable" hide-details clearable />
        <v-select v-model="status" :items="statuses" item-title="title" item-value="value" label="Статус" variant="outlined" density="comfortable" hide-details clearable />
        <v-select v-model="templateId" :items="templates" item-title="name" item-value="id" label="Шаблон" variant="outlined" density="comfortable" hide-details clearable />
        <v-select v-model="actorId" :items="actors" item-title="email" item-value="user_id" label="Участник" variant="outlined" density="comfortable" hide-details clearable />
        <v-btn type="submit" color="primary" class="text-none">Найти</v-btn>
      </form>
      <ImportsSkeleton v-if="loading" />
      <PageErrorState v-else-if="error" :description="error" @retry="search" />
      <AppEmptyState v-else-if="runs.length === 0" title="Запусков нет" description="История появится после первого dry-run или публикации." icon="mdi-history" />
      <div v-else class="table-scroll">
        <v-table aria-label="История импортов">
          <thead>
            <tr>
              <th scope="col">Когда</th>
              <th scope="col">Шаблон</th>
              <th scope="col">Тип</th>
              <th scope="col">Статус</th>
              <th scope="col">Задачи</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in runs" :key="item.id" tabindex="0" class="history-page__row" @click="openRun(item.id)" @keydown.enter="openRun(item.id)">
              <td>{{ formatSourceDateTime(item.created_at) }}</td>
              <td>{{ item.template_name }} · v{{ item.version_number }}</td>
              <td>{{ getImportLabel(item.kind) }}</td>
              <td><ImportStatusBadge :status="item.status" /></td>
              <td>{{ item.issue_keys.join(', ') || '—' }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import ImportStatusBadge from '@/components/imports/ImportStatusBadge.vue'
import ImportsSkeleton from '@/components/imports/ImportsSkeleton.vue'
import { useTemplatesApi, useWorkspaceApi } from '@/composables/Requests'
import { useHistory } from '@/composables/useHistory'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { getImportLabel } from '@/models/imports'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ImportTemplate, WorkspaceMember } from '@/types'

const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const templatesApi = useTemplatesApi()
const workspaceApi = useWorkspaceApi()
const { runs, loading, error, handleFetchHistory } = useHistory()
const templates = ref<ImportTemplate[]>([])
const actors = ref<WorkspaceMember[]>([])
const kind = ref<string | null>(null)
const status = ref<string | null>(null)
const templateId = ref<string | null>(null)
const actorId = ref<string | null>(null)
const kinds = [
  { title: 'Предпросмотр', value: 'dry_run' },
  { title: 'Публикация', value: 'publish' },
]
const statuses = ['queued', 'running', 'succeeded', 'partial', 'failed', 'cancelled'].map((value) => ({
  title: getImportLabel(value),
  value,
}))

const search = () =>
  handleFetchHistory({
    kind: kind.value || undefined,
    status: status.value || undefined,
    template_id: templateId.value || undefined,
    actor_id: actorId.value || undefined,
  })

const openRun = (id: string) => router.push(`/workspace/imports/${id}`)

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  const workspaceId = workspaceStore.currentWorkspaceId
  if (workspaceId) {
    templates.value = await templatesApi.listTemplates(workspaceId)
    const members = await workspaceApi.listMembers(workspaceId)
    actors.value = members.members
  }
  await search()
})
</script>

<style scoped>
.history-page h1 { margin: 0 0 8px; color: #1c1917; }
.history-page p { color: #78716c; }
.history-page__header, .history-page__filters { display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; }
.history-page__filters { align-items: center; flex-wrap: wrap; margin: 16px 0; }
.history-page__filters .v-select { max-width: 200px; }
.history-page__row { cursor: pointer; }
@media (max-width: 800px) {
  .history-page__header, .history-page__filters { flex-direction: column; align-items: stretch; }
  .history-page__filters .v-select { max-width: none; }
}
</style>
