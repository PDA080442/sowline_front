<template>
  <AppLayout>
    <div class="template-builder">
      <v-btn
        variant="text"
        class="text-none template-builder__back"
        prepend-icon="mdi-arrow-left"
        to="/workspace/templates"
      >
        К шаблонам
      </v-btn>

      <TemplatesSkeleton v-if="detailLoading && !template" />
      <PageErrorState v-else-if="detailError" :description="detailError" @retry="load" />

      <template v-else-if="template && version">
        <div class="template-builder__header">
          <div>
            <h1 class="template-builder__title">{{ template.name }}</h1>
            <p class="template-builder__subtitle">
              {{ template.jira_project_key }} · версия {{ version.version_number }}
            </p>
          </div>
          <div class="template-builder__actions">
            <TemplateStatusBadge :status="version.status" />
            <v-select
              :model-value="version.id"
              :items="versions"
              item-title="version_number"
              item-value="id"
              label="Версия"
              density="compact"
              variant="outlined"
              hide-details
              class="template-builder__version"
              @update:model-value="selectVersion"
            />
            <v-btn variant="outlined" class="text-none" :loading="validating" @click="validate"
              >Проверить</v-btn
            >
            <v-btn
              v-if="canEdit && editable"
              color="primary"
              class="text-none"
              :loading="saving"
              @click="save"
              >Сохранить черновик</v-btn
            >
            <v-btn
              v-if="canEdit && editable"
              variant="tonal"
              class="text-none"
              @click="handleSubmitReview"
              >На ревью</v-btn
            >
            <v-btn
              v-if="canPublish && version.status !== 'published'"
              color="primary"
              variant="flat"
              class="text-none"
              @click="handlePublish(false)"
            >
              Опубликовать
            </v-btn>
            <v-btn
              v-if="canEdit && template.library_status !== 'shared'"
              variant="outlined"
              class="text-none"
              @click="share"
            >
              В библиотеку
            </v-btn>
            <v-btn
              v-if="canEdit && template.library_status === 'shared'"
              variant="text"
              class="text-none"
              @click="unshare"
            >
              Убрать из библиотеки
            </v-btn>
          </div>
        </div>

        <p v-if="lockedById" class="template-builder__note" role="status">
          Шаблон редактирует другой участник ({{ lockedById }}). Сохранение недоступно, пока блокировка не снята.
        </p>
        <p v-if="!editable" class="template-builder__note">
          Эту версию нельзя менять. Сохранённые правила показаны только для чтения.
        </p>
        <p
          v-if="hints?.metadata_status && hints.metadata_status !== 'fresh'"
          class="template-builder__note"
        >
          Метаданные Jira в статусе «{{ hints.metadata_status }}». Обновите их на странице
          подключений, чтобы увидеть актуальные поля.
        </p>

        <TemplateRulesEditor
          v-model:rules="rules"
          :issue-types="hints?.issue_types ?? []"
          :columns="columns"
          :editable="canEdit && editable && !lockedById"
          :errors="fieldErrors"
        />
        <TemplateValidationPanel :validation="validation" />
        <TemplatePreviewPanel :columns="columns" :result="preview" :loading="previewLoading" @preview="runPreview" />
        <TemplateCoveragePanel :report="coverage" :loading="coverageLoading" @load="loadCoverage" />
        <TemplateMigrationPanel :report="migration" :loading="migrationLoading" @load="loadMigration" />
        <v-dialog v-model="confirmMigration" max-width="520" class="workspace-dialog">
          <v-card rounded="xl" class="pa-6">
            <h2 class="template-builder__title">Подтвердить публикацию?</h2>
            <p class="template-builder__subtitle">
              Метаданные Jira разошлись с опубликованной схемой. Публикация продолжится только после явного подтверждения.
            </p>
            <div class="template-builder__actions">
              <v-btn variant="outlined" class="text-none" @click="confirmMigration = false">Отмена</v-btn>
              <v-btn color="warning" class="text-none" @click="publishConfirmed">Опубликовать всё равно</v-btn>
            </div>
          </v-card>
        </v-dialog>
        <TemplateLifecyclePanel
          :note-value="version.note"
          :editable="canEdit && editable && !lockedById"
          :can-edit="canEdit"
          :can-publish="canPublish"
          :status="version.status"
          :comments="comments"
          :versions="versions"
          :compare-result="compareResult"
          :note-loading="noteLoading"
          @save-note="saveNote"
          @new-version="createDraft"
          @archive="archive"
          @review="review"
          @comment="addComment"
          @compare="compare"
        />
        <DiscussionPanel :comments="discussion" :can-edit="canEdit" :error="discussionError" @send="sendDiscussion" />
      </template>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import PageErrorState from '@/components/common/PageErrorState.vue'
import DiscussionPanel from '@/components/common/DiscussionPanel.vue'
import TemplateCoveragePanel from '@/components/templates/TemplateCoveragePanel.vue'
import TemplateLifecyclePanel from '@/components/templates/TemplateLifecyclePanel.vue'
import TemplateMigrationPanel from '@/components/templates/TemplateMigrationPanel.vue'
import TemplatePreviewPanel from '@/components/templates/TemplatePreviewPanel.vue'
import TemplateRulesEditor from '@/components/templates/TemplateRulesEditor.vue'
import TemplateStatusBadge from '@/components/templates/TemplateStatusBadge.vue'
import TemplatesSkeleton from '@/components/templates/TemplatesSkeleton.vue'
import TemplateValidationPanel from '@/components/templates/TemplateValidationPanel.vue'
import { useDiscussion, useEditLock } from '@/composables/useCollaboration'
import { useSourcesApi } from '@/composables/Requests'
import { useTemplates } from '@/composables/useTemplates'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { isDraftStatus, rulesFromApi, type RuleDraft } from '@/models/templates'
import { useWorkspaceStore } from '@/stores/workspace'

const route = useRoute()
const workspaceStore = useWorkspaceStore()
const sourcesApi = useSourcesApi()
const { handleFetchWorkspaces } = useWorkspace()
const {
  template,
  versions,
  version,
  hints,
  validation,
  comments,
  compareResult,
  preview,
  coverage,
  migration,
  migrationRequired,
  detailLoading,
  detailError,
  fieldErrors,
  handleFetchTemplate,
  handleSelectVersion,
  handleSaveRules,
  handleValidate,
  handlePublish,
  handleSubmitReview,
  handleUpdateNote,
  handleReview,
  handleCreateVersion,
  handleFetchComments,
  handleAddComment,
  handleCompare,
  handleArchive,
  handlePreviewRow,
  handleCoverage,
  handleMigration,
  handleShare,
  handleUnshare,
} = useTemplates()

const rules = ref<RuleDraft[]>([])
const columns = ref<string[]>([])
const saving = ref(false)
const validating = ref(false)
const noteLoading = ref(false)
const previewLoading = ref(false)
const coverageLoading = ref(false)
const migrationLoading = ref(false)
const confirmMigration = ref(false)
const templateId = computed(() => String(route.params.templateId ?? ''))
const { comments: discussion, error: discussionError, load: loadDiscussion, add: addDiscussion } = useDiscussion('template', () => templateId.value)
const { lockedById, acquire: acquireLock } = useEditLock('template', () => templateId.value)
const canEdit = computed(() => workspaceStore.canManageSources)
const canPublish = computed(() => workspaceStore.isWorkspaceAdmin)
const editable = computed(() => (version.value ? isDraftStatus(version.value.status) : false))

watch(
  version,
  (current) => {
    rules.value = current ? rulesFromApi(current.rules) : []
    if (current) handleFetchComments()
  },
  { immediate: true },
)

const loadColumns = async () => {
  const workspaceId = workspaceStore.currentWorkspaceId
  const sourceId = template.value?.source_id
  if (!workspaceId || !sourceId) {
    columns.value = []
    return
  }
  try {
    if (template.value?.source_type === 'google') {
      const source = await sourcesApi.getGoogleSheet(workspaceId, sourceId)
      columns.value = [
        ...new Set(
          source.tabs.flatMap((tab) => tab.columns.map((column) => column.name)).filter(Boolean),
        ),
      ]
    } else {
      const source = await sourcesApi.getFile(workspaceId, sourceId)
      columns.value = [
        ...new Set(
          source.sheets
            .flatMap((sheet) => sheet.columns.map((column) => column.name))
            .filter(Boolean),
        ),
      ]
    }
  } catch {
    columns.value = []
  }
}

const load = async () => {
  await handleFetchTemplate(templateId.value)
  await loadColumns()
  if (version.value) await handleCoverage()
}

const selectVersion = async (versionId: string) => {
  await handleSelectVersion(versionId)
}

const save = async () => {
  saving.value = true
  try {
    await handleSaveRules(rules.value)
  } finally {
    saving.value = false
  }
}

const saveNote = async (note: string) => {
  noteLoading.value = true
  try {
    await handleUpdateNote(note)
  } finally {
    noteLoading.value = false
  }
}

const createDraft = async () => {
  await handleCreateVersion(version.value?.note ?? '')
}

const archive = async () => {
  await handleArchive()
}

const review = async (decision: 'approved' | 'rejected', comment: string) => {
  await handleReview(decision, comment)
  await handleFetchComments()
}

const addComment = async (body: string) => {
  await handleAddComment(body)
}

const compare = async (left: string, right: string) => {
  await handleCompare(left, right)
}

const share = async () => {
  if (!template.value) return
  const updated = await handleShare(
    template.value.id,
    canPublish.value ? { featured: true, recommended: true } : {},
  )
  if (updated) template.value = updated
}

const unshare = async () => {
  if (!template.value) return
  const updated = await handleUnshare(template.value.id)
  if (updated) template.value = updated
}

const loadMigration = async () => {
  migrationLoading.value = true
  try {
    await handleMigration()
  } finally {
    migrationLoading.value = false
  }
}

const publishConfirmed = async () => {
  confirmMigration.value = false
  await handlePublish(true)
}

watch(migrationRequired, (required) => {
  if (required) confirmMigration.value = true
})

const loadCoverage = async () => {
  coverageLoading.value = true
  try {
    await handleCoverage()
  } finally {
    coverageLoading.value = false
  }
}

const runPreview = async (row: Record<string, string>) => {
  previewLoading.value = true
  try {
    await handlePreviewRow(row)
  } finally {
    previewLoading.value = false
  }
}

const validate = async () => {
  validating.value = true
  try {
    await handleValidate()
  } finally {
    validating.value = false
  }
}

const sendDiscussion = (body: string) => addDiscussion(body)

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await workspaceStore.resolveCurrentRole()
  await load()
  await acquireLock()
  await loadDiscussion()
})
</script>

<style scoped>
.template-builder__back {
  margin-bottom: 8px;
  padding-left: 0;
}
.template-builder__header,
.template-builder__actions {
  display: flex;
  gap: 12px;
}
.template-builder__header {
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}
.template-builder__actions {
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
}
.template-builder__title {
  margin: 0 0 8px;
  font-size: 1.75rem;
  color: #1c1917;
}
.template-builder__subtitle,
.template-builder__note {
  margin: 0 0 12px;
  color: #78716c;
}
.template-builder__version {
  max-width: 120px;
}
@media (max-width: 800px) {
  .template-builder__header,
  .template-builder__actions {
    flex-direction: column;
    align-items: stretch;
  }
  .template-builder__version {
    max-width: none;
  }
  .template-builder__title {
    font-size: 1.375rem;
  }
}
</style>
