<template>
  <AppLayout>
    <div class="sources-page">
      <div class="sources-page__header">
        <div>
          <h1 class="sources-page__title">Источники данных</h1>
          <p class="sources-page__subtitle">
            Excel, CSV и Google Sheets для импорта бэклога
            <strong v-if="workspaceName">{{ workspaceName }}</strong
            >.
          </p>
        </div>
        <div class="sources-page__header-actions">
          <v-btn
            variant="tonal"
            color="primary"
            class="text-none"
            prepend-icon="mdi-book-open-page-variant"
            @click="helpOpen = true"
          >
            Как добавить источник
          </v-btn>
          <v-btn
            variant="outlined"
            class="text-none"
            prepend-icon="mdi-content-save-outline"
            @click="openPresets"
          >
            Пресеты
          </v-btn>
          <v-btn
            v-if="canManage"
            color="primary"
            class="text-none"
            :prepend-icon="tab === 'files' ? 'mdi-upload' : 'mdi-google-spreadsheet'"
            @click="openCreate"
          >
            {{ tab === 'files' ? 'Загрузить файл' : 'Подключить таблицу' }}
          </v-btn>
        </div>
      </div>

      <v-tabs v-model="tab" color="primary" class="sources-page__tabs" aria-label="Тип источника">
        <v-tab value="files" class="text-none">Файлы</v-tab>
        <v-tab value="google" class="text-none">Google Sheets</v-tab>
      </v-tabs>

      <v-window v-model="tab" class="sources-page__window">
        <v-window-item value="files">
          <SourcesSkeleton v-if="filesLoading" />
          <PageErrorState
            v-else-if="filesError"
            :description="filesError"
            :loading="filesLoading"
            @retry="handleFetchFiles"
          />
          <AppEmptyState
            v-else-if="fileRows.length === 0"
            title="Нет файлов"
            description="Загрузите Excel или CSV, чтобы увидеть листы, колонки и превью строк."
            :action-label="canManage ? 'Загрузить файл' : undefined"
            icon="mdi-file-table-outline"
            @action="openCreate"
          />
          <SourcesTable
            v-else
            label="Файловые источники"
            :rows="fileRows"
            :can-manage="canManage"
            :action-loading="actionLoading"
            @open="openSource"
            @refresh="refreshSource"
            @deactivate="requestDeactivate"
          />
        </v-window-item>

        <v-window-item value="google">
          <SourcesSkeleton v-if="googleLoading" />
          <PageErrorState
            v-else-if="googleError"
            :description="googleError"
            :loading="googleLoading"
            @retry="handleFetchGoogle"
          />
          <AppEmptyState
            v-else-if="googleRows.length === 0"
            title="Нет таблиц Google Sheets"
            description="Подключите таблицу по ссылке. Структура и превью появятся после обновления снимка."
            :action-label="canManage ? 'Подключить таблицу' : undefined"
            icon="mdi-google-spreadsheet"
            @action="openCreate"
          />
          <SourcesTable
            v-else
            label="Источники Google Sheets"
            :rows="googleRows"
            :can-manage="canManage"
            :action-loading="actionLoading"
            @open="openSource"
            @refresh="refreshSource"
            @deactivate="requestDeactivate"
          />
        </v-window-item>
      </v-window>

      <SourceFileUploadDialog
        v-model="uploadOpen"
        :loading="submitLoading"
        :field-errors="fieldErrors"
        :presets="presets"
        @submit="submitUpload"
      />
      <GoogleSheetConnectDialog
        v-model="googleOpen"
        :loading="submitLoading"
        :field-errors="fieldErrors"
        :presets="presets"
        @submit="submitGoogle"
      />
      <DeactivateSourceDialog
        v-model="deactivateOpen"
        :source-name="deactivating?.name"
        :loading="deactivateLoading"
        @confirm="confirmDeactivate"
      />
      <SourceHelpDialog v-model="helpOpen" />
      <SourcePresetDialog
        v-model="presetsOpen"
        :source-type="presetSourceType"
        :presets="presets"
        :loading="presetsLoading"
        :saving="presetSaving"
        :error="presetsError"
        :field-errors="fieldErrors"
        :can-manage="canManage"
        @submit="submitPreset"
        @deactivate="deactivatePreset"
        @retry="reloadPresets"
      />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import DeactivateSourceDialog from '@/components/sources/DeactivateSourceDialog.vue'
import GoogleSheetConnectDialog from '@/components/sources/GoogleSheetConnectDialog.vue'
import SourceFileUploadDialog from '@/components/sources/SourceFileUploadDialog.vue'
import SourceHelpDialog from '@/components/sources/SourceHelpDialog.vue'
import SourcePresetDialog from '@/components/sources/SourcePresetDialog.vue'
import SourcesSkeleton from '@/components/sources/SourcesSkeleton.vue'
import SourcesTable from '@/components/sources/SourcesTable.vue'
import { useSources } from '@/composables/useSources'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import {
  SOURCE_POLL_INTERVAL_MS,
  isSourceInProgress,
  routeKindToSourceType,
  toFileTableRow,
  toGoogleTableRow,
  type GoogleSheetFormValues,
  type PresetFormValues,
  type SourceFileFormValues,
  type SourceRouteKind,
  type SourceTableRow,
} from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'

const route = useRoute()
const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const {
  files,
  googleSources,
  presets,
  filesLoading,
  googleLoading,
  presetsLoading,
  filesError,
  googleError,
  presetsError,
  fieldErrors,
  clearFieldErrors,
  handleFetchFiles,
  handleFetchGoogle,
  handleUploadFile,
  handleConnectGoogle,
  handleDeactivate,
  handleReparse,
  handleRefreshGoogle,
  handleFetchPresets,
  handleCreatePreset,
  handleDeactivatePreset,
} = useSources()

const uploadOpen = ref(false)
const googleOpen = ref(false)
const helpOpen = ref(false)
const presetsOpen = ref(false)
const deactivateOpen = ref(false)
const submitLoading = ref(false)
const presetSaving = ref(false)
const deactivateLoading = ref(false)
const deactivating = ref<SourceTableRow | null>(null)
const actionLoading = ref<Record<string, boolean>>({})
let pollTimer: ReturnType<typeof setInterval> | null = null

const canManage = computed(() => workspaceStore.canManageSources)
const workspaceName = computed(() => workspaceStore.selectedWorkspace?.name)
const fileRows = computed(() => files.value.map(toFileTableRow))
const googleRows = computed(() => googleSources.value.map(toGoogleTableRow))

const tab = computed<SourceRouteKind>({
  get: () => (route.query.tab === 'google' ? 'google' : 'files'),
  set: (value) => {
    router.replace({ query: { ...route.query, tab: value } })
  },
})

const presetSourceType = computed(() => routeKindToSourceType(tab.value))

const hasInProgress = computed(
  () =>
    files.value.some((item) => isSourceInProgress(item.status)) ||
    googleSources.value.some((item) => isSourceInProgress(item.status)),
)

const stopPoll = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

watch(hasInProgress, (busy) => {
  stopPoll()

  if (!busy) {
    return
  }

  pollTimer = setInterval(() => {
    handleFetchFiles({ silent: true })
    handleFetchGoogle({ silent: true })
  }, SOURCE_POLL_INTERVAL_MS)
})

const openCreate = async () => {
  clearFieldErrors()
  await handleFetchPresets(presetSourceType.value)

  if (tab.value === 'files') {
    uploadOpen.value = true
    return
  }

  googleOpen.value = true
}

const openPresets = async () => {
  clearFieldErrors()
  presetsOpen.value = true
  await handleFetchPresets(presetSourceType.value)
}

const reloadPresets = () => handleFetchPresets(presetSourceType.value)

const openSource = (row: SourceTableRow) => {
  router.push(`/workspace/sources/${row.kind}/${row.id}`)
}

const setActionLoading = (row: SourceTableRow, value: boolean) => {
  actionLoading.value = { ...actionLoading.value, [`${row.kind}-${row.id}`]: value }
}

const refreshSource = async (row: SourceTableRow) => {
  setActionLoading(row, true)

  try {
    const ok =
      row.kind === 'files' ? await handleReparse(row.id) : await handleRefreshGoogle(row.id)

    if (ok) {
      await Promise.all([handleFetchFiles({ silent: true }), handleFetchGoogle({ silent: true })])
    }
  } finally {
    setActionLoading(row, false)
  }
}

const requestDeactivate = (row: SourceTableRow) => {
  deactivating.value = row
  deactivateOpen.value = true
}

const confirmDeactivate = async () => {
  if (!deactivating.value) {
    return
  }

  deactivateLoading.value = true

  try {
    const ok = await handleDeactivate(deactivating.value.kind, deactivating.value.id)

    if (ok) {
      deactivateOpen.value = false
      await Promise.all([handleFetchFiles({ silent: true }), handleFetchGoogle({ silent: true })])
      deactivating.value = null
    }
  } finally {
    deactivateLoading.value = false
  }
}

const submitUpload = async (values: SourceFileFormValues) => {
  submitLoading.value = true

  try {
    const created = await handleUploadFile(values)

    if (created) {
      uploadOpen.value = false
      router.push(`/workspace/sources/files/${created.id}`)
    }
  } finally {
    submitLoading.value = false
  }
}

const submitGoogle = async (values: GoogleSheetFormValues) => {
  submitLoading.value = true

  try {
    const created = await handleConnectGoogle(values)

    if (created) {
      googleOpen.value = false
      router.push(`/workspace/sources/google/${created.id}`)
    }
  } finally {
    submitLoading.value = false
  }
}

const submitPreset = async (values: PresetFormValues) => {
  presetSaving.value = true

  try {
    await handleCreatePreset(presetSourceType.value, values)
  } finally {
    presetSaving.value = false
  }
}

const deactivatePreset = async (presetId: string) => {
  await handleDeactivatePreset(presetId)
}

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) {
    await handleFetchWorkspaces()
  }

  await workspaceStore.resolveCurrentRole()
  await Promise.all([handleFetchFiles(), handleFetchGoogle()])
})

onUnmounted(stopPoll)
</script>

<style scoped>
.sources-page__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.sources-page__title {
  margin: 0 0 8px;
  font-size: 1.75rem;
  font-weight: 700;
  color: #1c1917;
}

.sources-page__subtitle {
  margin: 0;
  font-size: 0.9375rem;
  color: #78716c;
  line-height: 1.5;
}

.sources-page__header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  flex-shrink: 0;
}

.sources-page__tabs {
  margin-bottom: 20px;
}

@media (max-width: 800px) {
  .sources-page__header {
    flex-direction: column;
  }

  .sources-page__header-actions,
  .sources-page__header-actions .v-btn {
    width: 100%;
  }

  .sources-page__title {
    font-size: 1.375rem;
  }
}
</style>
