<template>
  <AppLayout>
    <div class="templates-page">
      <div class="templates-page__header">
        <div>
          <h1 class="templates-page__title">Шаблоны маппинга</h1>
          <p class="templates-page__subtitle">
            Правила, по которым строки источника становятся задачами Jira
            <strong v-if="workspaceName">{{ workspaceName }}</strong
            >.
          </p>
        </div>
        <div class="templates-page__actions">
          <v-btn
            variant="tonal"
            color="primary"
            class="text-none"
            prepend-icon="mdi-book-open-page-variant"
            @click="helpOpen = true"
          >
            Как устроен конструктор
          </v-btn>
          <v-btn variant="outlined" class="text-none" prepend-icon="mdi-bookshelf" to="/workspace/templates/library">
            Библиотека
          </v-btn>
          <v-btn
            v-if="canEdit"
            color="primary"
            class="text-none"
            prepend-icon="mdi-plus"
            @click="openCreate"
          >
            Новый шаблон
          </v-btn>
        </div>
      </div>

      <v-btn-toggle
        v-model="listFilter"
        mandatory
        color="primary"
        class="templates-page__filter"
        divided
      >
        <v-btn value="all" class="text-none">Все</v-btn>
        <v-btn value="drafts" class="text-none">Черновики</v-btn>
      </v-btn-toggle>

      <TemplatesSkeleton v-if="loading" />
      <PageErrorState v-else-if="error" :description="error" @retry="handleFetchTemplates" />
      <AppEmptyState
        v-else-if="visibleTemplates.length === 0"
        title="Нет шаблонов"
        description="Создайте черновик на основе подключения Jira и источника."
        icon="mdi-file-document-outline"
        :action-label="canEdit ? 'Новый шаблон' : undefined"
        @action="openCreate"
      />
      <div v-else class="table-scroll">
        <v-table aria-label="Шаблоны импорта">
          <thead>
            <tr>
              <th scope="col">Название</th>
              <th scope="col">Проект</th>
              <th scope="col">Версия</th>
              <th scope="col">Обновлён</th>
              <th v-if="canEdit" scope="col" class="text-right">Действия</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in visibleTemplates"
              :key="item.id"
              tabindex="0"
              class="templates-page__row"
              @click="openTemplate(item.id)"
              @keydown.enter="openTemplate(item.id)"
            >
              <td>
                <div class="templates-page__name">{{ item.name }}</div>
                <div class="templates-page__meta">{{ sourceLabel(item) }}</div>
              </td>
              <td>{{ item.jira_project_key || '—' }}</td>
              <td>
                <TemplateStatusBadge
                  v-if="item.latest_version"
                  :status="item.latest_version.status"
                />
                <span v-else>—</span>
              </td>
              <td>{{ formatSourceDateTime(item.updated_at) }}</td>
              <td v-if="canEdit" class="text-right" @click.stop>
                <v-btn
                  icon="mdi-content-copy"
                  variant="text"
                  size="small"
                  :aria-label="`Копировать шаблон ${item.name}`"
                  @click="askCopy(item)"
                />
                <v-btn
                  icon="mdi-delete-outline"
                  variant="text"
                  size="small"
                  :aria-label="`Удалить шаблон ${item.name}`"
                  @click="askDelete(item)"
                />
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>

      <TemplateCopyDialog
        v-model="copyOpen"
        :loading="copying"
        :source-name="copyingTemplate?.name"
        :connections="connections"
        @submit="copyTemplate"
      />
      <TemplateCreateDialog
        v-model="createOpen"
        :loading="creating"
        :field-errors="fieldErrors"
        :connections="connections"
        :files="files"
        :google-sources="googleSources"
        @submit="createTemplate"
      />
      <TemplateHelpDialog v-model="helpOpen" />
      <v-dialog v-model="deleteOpen" max-width="480" class="workspace-dialog">
        <v-card rounded="xl" class="pa-6">
          <h2 class="templates-page__title">Удалить шаблон?</h2>
          <p class="templates-page__subtitle">
            {{ deleting?.name }} исчезнет из списка. Опубликованные снимки правил останутся в
            истории.
          </p>
          <div class="templates-page__actions">
            <v-btn variant="outlined" class="text-none" @click="deleteOpen = false">Отмена</v-btn>
            <v-btn
              color="warning"
              class="text-none"
              :loading="deletingLoading"
              @click="confirmDelete"
              >Удалить</v-btn
            >
          </div>
        </v-card>
      </v-dialog>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import TemplateCopyDialog from '@/components/templates/TemplateCopyDialog.vue'
import TemplateCreateDialog from '@/components/templates/TemplateCreateDialog.vue'
import TemplateHelpDialog from '@/components/templates/TemplateHelpDialog.vue'
import TemplateStatusBadge from '@/components/templates/TemplateStatusBadge.vue'
import TemplatesSkeleton from '@/components/templates/TemplatesSkeleton.vue'
import { useJiraApi, useSourcesApi } from '@/composables/Requests'
import { useTemplates } from '@/composables/useTemplates'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type {
  GoogleSheetSourceListItem,
  ImportTemplate,
  JiraConnection,
  SourceFileListItem,
} from '@/types'

const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const jiraApi = useJiraApi()
const sourcesApi = useSourcesApi()
const {
  templates,
  loading,
  error,
  fieldErrors,
  handleFetchTemplates,
  handleCreateTemplate,
  handleCopy,
  handleDeactivate,
} = useTemplates()

const createOpen = ref(false)
const helpOpen = ref(false)
const creating = ref(false)
const connections = ref<JiraConnection[]>([])
const files = ref<SourceFileListItem[]>([])
const googleSources = ref<GoogleSheetSourceListItem[]>([])
const listFilter = ref<'all' | 'drafts'>('all')
const copyOpen = ref(false)
const copying = ref(false)
const copyingTemplate = ref<ImportTemplate | null>(null)
const deleteOpen = ref(false)
const deleting = ref<ImportTemplate | null>(null)
const deletingLoading = ref(false)

const visibleTemplates = computed(() =>
  listFilter.value === 'drafts'
    ? templates.value.filter((item) => item.latest_version?.status === 'draft')
    : templates.value,
)

const canEdit = computed(() => workspaceStore.canManageSources)
const workspaceName = computed(() => workspaceStore.selectedWorkspace?.name)

const sourceLabel = (item: ImportTemplate) => {
  if (!item.source_id) return 'Без привязанного источника'
  return item.source_type === 'google' ? 'Google Sheets' : 'Файл'
}

const openTemplate = (id: string) => {
  router.push(`/workspace/templates/${id}`)
}

const openCreate = async () => {
  const workspaceId = workspaceStore.currentWorkspaceId
  if (!workspaceId) return
  const [nextConnections, nextFiles, nextGoogle] = await Promise.all([
    jiraApi.listConnections(workspaceId),
    sourcesApi.listFiles(workspaceId),
    sourcesApi.listGoogleSheets(workspaceId),
  ])
  connections.value = nextConnections
  files.value = nextFiles
  googleSources.value = nextGoogle
  createOpen.value = true
}

const createTemplate = async (values: {
  name: string
  description: string
  jira_connection_id: string
  source_type: '' | 'file' | 'google'
  source_id: string | null
}) => {
  creating.value = true
  try {
    const created = await handleCreateTemplate({
      name: values.name,
      description: values.description,
      jira_connection_id: values.jira_connection_id,
      source_type: values.source_type || undefined,
      source_id: values.source_id,
    })
    if (created) {
      createOpen.value = false
      router.push(`/workspace/templates/${created.id}`)
    }
  } finally {
    creating.value = false
  }
}

const askCopy = async (item: ImportTemplate) => {
  const workspaceId = workspaceStore.currentWorkspaceId
  if (!workspaceId) return
  connections.value = await jiraApi.listConnections(workspaceId)
  copyingTemplate.value = item
  copyOpen.value = true
}

const copyTemplate = async (values: { name: string; jira_connection_id?: string }) => {
  if (!copyingTemplate.value) return
  copying.value = true
  try {
    const copied = await handleCopy(copyingTemplate.value.id, values)
    if (copied) {
      copyOpen.value = false
      router.push(`/workspace/templates/${copied.id}`)
    }
  } finally {
    copying.value = false
  }
}

const askDelete = (item: ImportTemplate) => {
  deleting.value = item
  deleteOpen.value = true
}

const confirmDelete = async () => {
  if (!deleting.value) return
  deletingLoading.value = true
  try {
    const ok = await handleDeactivate(deleting.value.id)
    if (ok) deleteOpen.value = false
  } finally {
    deletingLoading.value = false
  }
}

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await workspaceStore.resolveCurrentRole()
  await handleFetchTemplates()
})
</script>

<style scoped>
.templates-page__header,
.templates-page__actions {
  display: flex;
  gap: 12px;
}
.templates-page__filter {
  margin-bottom: 16px;
}
.templates-page__header {
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}
.templates-page__actions {
  flex-wrap: wrap;
  justify-content: flex-end;
}
.templates-page__title {
  margin: 0 0 8px;
  font-size: 1.75rem;
  color: #1c1917;
}
.templates-page__subtitle,
.templates-page__meta {
  margin: 0;
  color: #78716c;
}
.templates-page__name {
  font-weight: 600;
  color: #1c1917;
}
.templates-page__row {
  cursor: pointer;
}
.templates-page__row:focus-visible {
  outline: 2px solid #16a34a;
}
@media (max-width: 800px) {
  .templates-page__header,
  .templates-page__actions {
    flex-direction: column;
    align-items: stretch;
  }
  .templates-page__title {
    font-size: 1.375rem;
  }
}
</style>
