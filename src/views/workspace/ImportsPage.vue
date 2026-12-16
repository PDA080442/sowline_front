<template>
  <AppLayout>
    <div class="imports-page">
      <div class="imports-page__header">
        <div>
          <h1>Прогоны импорта</h1>
          <p>Предпросмотр показывает будущий backlog до публикации в Jira.</p>
        </div>
        <v-btn variant="outlined" class="text-none" to="/workspace/imports/schedules">Расписания</v-btn>
        <v-btn v-if="canEdit" color="primary" class="text-none" prepend-icon="mdi-play" @click="openStart">
          Новый предпросмотр
        </v-btn>
      </div>
      <ImportsSkeleton v-if="loading" />
      <PageErrorState v-else-if="error" :description="error" @retry="handleFetchJobs" />
      <AppEmptyState
        v-else-if="jobs.length === 0"
        title="Прогонов ещё нет"
        description="Запустите dry-run по шаблону и снимку источника."
        icon="mdi-file-search-outline"
        :action-label="canEdit ? 'Новый предпросмотр' : undefined"
        @action="openStart"
      />
      <div v-else class="table-scroll">
        <v-table aria-label="Прогоны импорта">
          <thead>
            <tr>
              <th scope="col">Когда</th>
              <th scope="col">Тип</th>
              <th scope="col">Статус</th>
              <th scope="col">Этап</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in jobs" :key="item.id" tabindex="0" class="imports-page__row" @click="openJob(item.id)" @keydown.enter="openJob(item.id)">
              <td>{{ formatSourceDateTime(item.created_at) }}</td>
              <td>{{ getImportLabel(item.kind) }}</td>
              <td><ImportStatusBadge :status="item.status" /></td>
              <td>{{ describeJobStage(item.status, item.stage, item.kind) }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>
      <v-dialog v-model="startOpen" max-width="560" class="workspace-dialog">
        <v-card rounded="xl" class="pa-6">
          <h2>Новый предпросмотр</h2>
          <v-select v-model="templateId" :items="templates" item-title="name" item-value="id" label="Шаблон" variant="outlined" class="mt-4" @update:model-value="loadTemplateOptions" />
          <v-select v-model="versionId" :items="versions" item-title="version_number" item-value="id" label="Версия" variant="outlined" />
          <v-select v-model="snapshotId" :items="snapshots" item-title="title" item-value="id" label="Снимок источника" variant="outlined" clearable />
          <div class="imports-page__actions">
            <v-btn variant="outlined" class="text-none" @click="startOpen = false">Отмена</v-btn>
            <v-btn color="primary" class="text-none" :loading="starting" :disabled="!templateId" @click="start">Запустить</v-btn>
          </div>
        </v-card>
      </v-dialog>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import ImportStatusBadge from '@/components/imports/ImportStatusBadge.vue'
import ImportsSkeleton from '@/components/imports/ImportsSkeleton.vue'
import { useSourcesApi, useTemplatesApi } from '@/composables/Requests'
import { useImports } from '@/composables/useImports'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { describeJobStage, getImportLabel } from '@/models/imports'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ImportTemplate, SourceSnapshotListItem, TemplateVersionSummary } from '@/types'

const route = useRoute()
const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const templatesApi = useTemplatesApi()
const sourcesApi = useSourcesApi()
const { jobs, loading, error, handleFetchJobs, handleCreateDryRun } = useImports()

const startOpen = ref(false)
const starting = ref(false)
const templates = ref<ImportTemplate[]>([])
const versions = ref<TemplateVersionSummary[]>([])
const snapshots = ref<Array<SourceSnapshotListItem & { title: string }>>([])
const templateId = ref('')
const versionId = ref<string | null>(null)
const snapshotId = ref<string | null>(null)
const canEdit = computed(() => workspaceStore.canManageSources)

const openJob = (id: string) => router.push(`/workspace/imports/${id}`)

const loadTemplateOptions = async () => {
  const workspaceId = workspaceStore.currentWorkspaceId
  const template = templates.value.find((item) => item.id === templateId.value)
  if (!workspaceId || !template) return
  versions.value = await templatesApi.listVersions(workspaceId, template.id)
  versionId.value = versions.value.find((item) => item.status === 'published')?.id ?? versions.value[0]?.id ?? null
  snapshots.value = []
  snapshotId.value = null
  if (!template.source_id) return
  const listed = template.source_type === 'google'
    ? await sourcesApi.listGoogleSnapshots(workspaceId, template.source_id)
    : await sourcesApi.listFileSnapshots(workspaceId, template.source_id)
  snapshots.value = listed.map((item) => ({ ...item, title: formatSourceDateTime(item.created_at) }))
  snapshotId.value = listed.find((item) => item.is_active)?.id ?? listed[0]?.id ?? null
}

const openStart = async () => {
  const workspaceId = workspaceStore.currentWorkspaceId
  if (!workspaceId) return
  templates.value = await templatesApi.listTemplates(workspaceId)
  templateId.value = templates.value[0]?.id ?? ''
  await loadTemplateOptions()
  startOpen.value = true
}

const start = async () => {
  if (!templateId.value) return
  starting.value = true
  try {
    const created = await handleCreateDryRun({
      template_id: templateId.value,
      version_id: versionId.value,
      snapshot_id: snapshotId.value,
      kind: 'dry_run',
    })
    if (created) {
      startOpen.value = false
      router.push(`/workspace/imports/${created.id}`)
    }
  } finally {
    starting.value = false
  }
}

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await workspaceStore.resolveCurrentRole()
  await handleFetchJobs()
  if (route.query.create === '1' && canEdit.value) await openStart()
})
</script>

<style scoped>
.imports-page h1, .imports-page h2 { margin: 0 0 8px; color: #1c1917; }
.imports-page p { color: #78716c; }
.imports-page__header, .imports-page__actions { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
.imports-page__actions { justify-content: flex-end; margin-top: 12px; }
.imports-page__row { cursor: pointer; }
.imports-page__row:focus-visible { outline: 2px solid #16a34a; }
@media (max-width: 800px) {
  .imports-page__header { flex-direction: column; }
}
</style>
