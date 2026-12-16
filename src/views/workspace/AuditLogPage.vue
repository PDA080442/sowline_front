<template>
  <AppLayout>
    <div class="audit-page">
      <v-btn variant="text" class="text-none" prepend-icon="mdi-arrow-left" to="/workspace/history">К истории</v-btn>
      <h1>Журнал аудита</h1>
      <p>Критические действия workspace. Секреты в журнал не попадают.</p>
      <form class="audit-page__filters" @submit.prevent="search">
        <v-text-field v-model="action" label="Действие" variant="outlined" density="comfortable" hide-details placeholder="import_job.publish.requested" />
        <v-text-field v-model="entityType" label="Тип сущности" variant="outlined" density="comfortable" hide-details placeholder="import_job" />
        <v-btn type="submit" color="primary" class="text-none">Найти</v-btn>
      </form>
      <ImportsSkeleton v-if="loading" />
      <PageErrorState v-else-if="error" :description="error" @retry="search" />
      <AppEmptyState v-else-if="audit.length === 0" title="Записей нет" description="Журнал пополнится после подключений, шаблонов и публикаций." icon="mdi-shield-search" />
      <div v-else class="table-scroll">
        <v-table aria-label="Журнал аудита">
          <thead>
            <tr>
              <th scope="col">Когда</th>
              <th scope="col">Действие</th>
              <th scope="col">Сущность</th>
              <th scope="col">Кто</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in audit" :key="item.id">
              <td>{{ formatSourceDateTime(item.created_at) }}</td>
              <td :title="item.action">{{ auditActionLabel(item.action) }}</td>
              <td :title="item.entity_id">
                <RouterLink v-if="linkFor(item)" :to="linkFor(item)">{{ nameFor(item) }}</RouterLink>
                <span v-else>{{ nameFor(item) }}</span>
              </td>
              <td :title="item.actor_id || undefined">{{ actorFor(item) }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import ImportsSkeleton from '@/components/imports/ImportsSkeleton.vue'
import { useImportsApi, useJiraApi, useTemplatesApi, useWorkspaceApi } from '@/composables/Requests'
import { useHistory } from '@/composables/useHistory'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { auditActionLabel, auditEntityLink, auditEntityName, shortId } from '@/models/audit'
import { getImportLabel } from '@/models/imports'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { AuditLogEntry } from '@/types'

const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const templatesApi = useTemplatesApi()
const workspaceApi = useWorkspaceApi()
const importsApi = useImportsApi()
const jiraApi = useJiraApi()
const { audit, loading, error, handleFetchAudit } = useHistory()
const names = ref<Record<string, string>>({})
const actors = ref<Record<string, string>>({})
const action = ref('')
const entityType = ref('')

const loadNames = async () => {
  const workspaceId = workspaceStore.currentWorkspaceId
  if (!workspaceId) return
  const [templates, members, jobs, connections] = await Promise.all([
    templatesApi.listTemplates(workspaceId).catch(() => []),
    workspaceApi.listMembers(workspaceId).catch(() => ({ members: [] })),
    importsApi.listJobs(workspaceId).catch(() => []),
    jiraApi.listConnections(workspaceId).catch(() => []),
  ])
  const next: Record<string, string> = {}
  for (const template of templates) next[template.id] = template.name
  for (const job of jobs) next[job.id] = `${getImportLabel(job.kind)} ${shortId(job.id)}`
  for (const connection of connections) next[connection.id] = connection.name
  const actorMap: Record<string, string> = {}
  for (const member of members.members) actorMap[member.user_id] = member.email
  names.value = next
  actors.value = actorMap
}

const nameFor = (item: AuditLogEntry) =>
  auditEntityName(item.entity_type, item.entity_id, item.payload, names.value)

const linkFor = (item: AuditLogEntry) => auditEntityLink(item.entity_type, item.entity_id)

const actorFor = (item: AuditLogEntry) => {
  if (!item.actor_id) return '—'
  return actors.value[item.actor_id] ?? shortId(item.actor_id)
}

const search = () =>
  handleFetchAudit({
    action: action.value.trim() || undefined,
    entity_type: entityType.value.trim() || undefined,
  })

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await loadNames()
  await search()
})
</script>

<style scoped>
.audit-page h1 { margin: 8px 0; color: #1c1917; }
.audit-page p { color: #78716c; }
.audit-page__filters { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin: 16px 0; }
.audit-page__filters .v-text-field { max-width: 280px; }
@media (max-width: 800px) {
  .audit-page__filters { flex-direction: column; align-items: stretch; }
  .audit-page__filters .v-text-field { max-width: none; }
}
</style>
