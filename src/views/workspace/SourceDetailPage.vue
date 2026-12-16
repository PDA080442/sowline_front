<template>
  <AppLayout>
    <div class="source-detail">
      <v-btn
        variant="text"
        class="text-none source-detail__back"
        prepend-icon="mdi-arrow-left"
        :to="{ path: '/workspace/sources', query: kind ? { tab: kind } : {} }"
      >
        К источникам
      </v-btn>

      <SourcesSkeleton v-if="detailLoading && !current" />

      <PageErrorState v-else-if="detailError" :description="detailError" @retry="load" />

      <template v-else-if="current">
        <div class="source-detail__header">
          <div>
            <h1 class="source-detail__title">{{ current.name }}</h1>
            <p class="source-detail__subtitle">{{ subtitle }}</p>
          </div>
          <div class="source-detail__actions">
            <SourceStatusBadge :status="current.status" />
            <v-btn
              v-if="canManage"
              variant="outlined"
              class="text-none"
              prepend-icon="mdi-refresh"
              :loading="actionLoading"
              :disabled="isSourceInProgress(current.status)"
              @click="refresh"
            >
              {{ kind === 'files' ? 'Разобрать снова' : 'Обновить' }}
            </v-btn>
            <v-btn
              v-if="canManage"
              variant="outlined"
              class="text-none"
              prepend-icon="mdi-content-save-outline"
              @click="openPreset"
            >
              Применить пресет
            </v-btn>
            <v-btn
              v-if="canManage"
              variant="text"
              color="warning"
              class="text-none"
              prepend-icon="mdi-delete-outline"
              @click="deactivateOpen = true"
            >
              Удалить
            </v-btn>
          </div>
        </div>

        <p v-if="current.error_message" class="source-detail__error" role="alert">
          <span :title="backendMessageTooltip(current.error_message)">{{ localizeBackendMessage(current.error_message) }}</span>
        </p>

        <section v-if="fileDetail" class="source-detail__facts" aria-label="Параметры файла">
          <div>
            <span>Тип</span>
            <strong>{{ fileDetail.file_type.toUpperCase() }}</strong>
          </div>
          <div>
            <span>Размер</span>
            <strong>{{ formatFileSize(fileDetail.size_bytes) }}</strong>
          </div>
          <div>
            <span>Кодировка</span>
            <strong>{{ fileDetail.encoding || '—' }}</strong>
          </div>
          <div>
            <span>Разделитель</span>
            <strong>{{ getDelimiterLabel(fileDetail.delimiter) }}</strong>
          </div>
          <div>
            <span>Уверенность</span>
            <strong>{{ formatConfidence(fileDetail.encoding_confidence) }}</strong>
          </div>
          <div>
            <span>Пресет</span>
            <strong>{{ fileDetail.applied_preset?.name || '—' }}</strong>
          </div>
        </section>

        <section
          v-else-if="googleDetail"
          class="source-detail__facts"
          aria-label="Параметры таблицы"
        >
          <div>
            <span>Таблица</span>
            <strong>
              <a :href="googleDetail.spreadsheet_url" target="_blank" rel="noopener noreferrer">
                Открыть в Google Sheets
              </a>
            </strong>
          </div>
          <div>
            <span>Лист</span>
            <strong>{{ googleDetail.worksheet_title || 'Все' }}</strong>
          </div>
          <div>
            <span>Синхронизация</span>
            <strong>{{ formatSourceDateTime(googleDetail.synced_at) }}</strong>
          </div>
          <div>
            <span>Пресет</span>
            <strong>{{ googleDetail.applied_preset?.name || '—' }}</strong>
          </div>
        </section>

        <form
          v-if="canManage && kind === 'files' && fileDetail?.file_type === 'csv'"
          class="source-detail__reparse"
          @submit.prevent="refresh"
        >
          <h2>Параметры повторного разбора</h2>
          <div class="source-detail__reparse-fields">
            <v-select
              v-model="delimiter"
              label="Разделитель"
              :items="CSV_DELIMITER_OPTIONS"
              item-title="title"
              item-value="value"
              variant="outlined"
              density="comfortable"
              hide-details
              clearable
            />
            <v-select
              v-model="encoding"
              label="Кодировка"
              :items="encodingItems"
              variant="outlined"
              density="comfortable"
              hide-details
              clearable
            />
          </div>
        </form>

        <SourceWarnings v-if="fileDetail" :warnings="fileDetail.warnings" />

        <section aria-labelledby="source-structure-title">
          <h2 id="source-structure-title" class="source-detail__section-title">
            Структура и превью
          </h2>
          <p
            v-if="isSourceInProgress(current.status)"
            class="source-detail__note"
            aria-live="polite"
          >
            Источник обрабатывается. Превью появится, когда статус станет «Готов».
          </p>
          <AppEmptyState
            v-else-if="sheets.length === 0"
            title="Нет листов"
            description="После успешного разбора здесь появятся колонки и первые строки."
            icon="mdi-table-off"
          />
          <SourcePreviewTable v-for="sheet in sheets" :key="sheet.id" :sheet="sheet" />
        </section>

        <SourceHistoryPanel
          :runs="refreshRuns"
          :snapshots="snapshots"
          :compare-result="compareResult"
          :loading="historyLoading"
          :compare-loading="compareLoading"
          :error="historyError"
          @compare="compare"
        />
      </template>

      <DeactivateSourceDialog
        v-model="deactivateOpen"
        :source-name="current?.name"
        :loading="deactivateLoading"
        @confirm="confirmDeactivate"
      />
      <ApplyPresetDialog
        v-model="presetOpen"
        :presets="presets"
        :loading="presetLoading"
        @confirm="applyPreset"
      />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import ApplyPresetDialog from '@/components/sources/ApplyPresetDialog.vue'
import DeactivateSourceDialog from '@/components/sources/DeactivateSourceDialog.vue'
import SourceHistoryPanel from '@/components/sources/SourceHistoryPanel.vue'
import SourcePreviewTable from '@/components/sources/SourcePreviewTable.vue'
import SourceStatusBadge from '@/components/sources/SourceStatusBadge.vue'
import SourcesSkeleton from '@/components/sources/SourcesSkeleton.vue'
import SourceWarnings from '@/components/sources/SourceWarnings.vue'
import { useSources } from '@/composables/useSources'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import {
  CSV_DELIMITER_OPTIONS,
  SOURCE_ENCODING_OPTIONS,
  SOURCE_POLL_INTERVAL_MS,
  formatFileSize,
  formatSourceDateTime,
  getDelimiterLabel,
  isSourceInProgress,
  isSourceRouteKind,
  routeKindToSourceType,
} from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'

const route = useRoute()
const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const {
  fileDetail,
  googleDetail,
  presets,
  refreshRuns,
  snapshots,
  compareResult,
  detailLoading,
  historyLoading,
  detailError,
  historyError,
  handleFetchDetail,
  handleFetchHistory,
  handleCompareSnapshots,
  handleDeactivate,
  handleReparse,
  handleRefreshGoogle,
  handleFetchPresets,
  handleApplyPreset,
} = useSources()

const actionLoading = ref(false)
const compareLoading = ref(false)
const deactivateOpen = ref(false)
const deactivateLoading = ref(false)
const presetOpen = ref(false)
const presetLoading = ref(false)
const delimiter = ref<string | null>(null)
const encoding = ref<string | null>(null)
const encodingItems = [...SOURCE_ENCODING_OPTIONS]
let pollTimer: ReturnType<typeof setInterval> | null = null

const kind = computed(() => {
  const value = String(route.params.kind ?? '')
  return isSourceRouteKind(value) ? value : null
})

const sourceId = computed(() => String(route.params.sourceId ?? ''))
const canManage = computed(() => workspaceStore.canManageSources)
const current = computed(() => fileDetail.value ?? googleDetail.value)

const sheets = computed(() => {
  if (fileDetail.value) {
    return fileDetail.value.sheets
  }

  return googleDetail.value?.tabs ?? []
})

const formatConfidence = (value: number | null) => {
  if (value === null || Number.isNaN(value)) {
    return '—'
  }

  return `${Math.round(value * 100)}%`
}

const subtitle = computed(() => {
  if (fileDetail.value) {
    return `Файл · добавлен ${formatSourceDateTime(fileDetail.value.created_at)}`
  }

  if (googleDetail.value) {
    return `Google Sheets · ${googleDetail.value.spreadsheet_id}`
  }

  return ''
})

const stopPoll = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

const syncPoll = () => {
  stopPoll()

  if (!current.value || !kind.value || !isSourceInProgress(current.value.status)) {
    return
  }

  pollTimer = setInterval(() => {
    if (kind.value) {
      handleFetchDetail(kind.value, sourceId.value, true)
    }
  }, SOURCE_POLL_INTERVAL_MS)
}

watch(
  () => current.value?.status,
  (status, previous) => {
    syncPoll()

    if (
      kind.value &&
      previous &&
      isSourceInProgress(previous) &&
      status &&
      !isSourceInProgress(status)
    ) {
      handleFetchHistory(kind.value, sourceId.value)
    }
  },
)

const load = async () => {
  if (!kind.value || !sourceId.value) {
    router.replace('/workspace/sources')
    return
  }

  await handleFetchDetail(kind.value, sourceId.value)

  if (!detailError.value) {
    await handleFetchHistory(kind.value, sourceId.value)
  }

  syncPoll()
}

const refresh = async () => {
  if (!kind.value) {
    return
  }

  actionLoading.value = true

  try {
    const ok =
      kind.value === 'files'
        ? await handleReparse(sourceId.value, {
            delimiter: (delimiter.value || '') as '' | 'comma' | 'semicolon' | 'tab' | 'pipe',
            encoding: encoding.value || '',
          })
        : await handleRefreshGoogle(sourceId.value)

    if (ok) {
      await handleFetchDetail(kind.value, sourceId.value, true)
      syncPoll()
    }
  } finally {
    actionLoading.value = false
  }
}

const compare = async () => {
  if (!kind.value) {
    return
  }

  compareLoading.value = true

  try {
    await handleCompareSnapshots(kind.value, sourceId.value)
  } finally {
    compareLoading.value = false
  }
}

const confirmDeactivate = async () => {
  if (!kind.value) {
    return
  }

  deactivateLoading.value = true

  try {
    const ok = await handleDeactivate(kind.value, sourceId.value)

    if (ok) {
      router.push({ path: '/workspace/sources', query: { tab: kind.value } })
    }
  } finally {
    deactivateLoading.value = false
  }
}

const openPreset = async () => {
  if (!kind.value) {
    return
  }

  presetOpen.value = true
  await handleFetchPresets(routeKindToSourceType(kind.value))
}

const applyPreset = async (presetId: string) => {
  if (!kind.value) {
    return
  }

  presetLoading.value = true

  try {
    const ok = await handleApplyPreset(kind.value, sourceId.value, presetId)

    if (ok) {
      presetOpen.value = false
      await handleFetchDetail(kind.value, sourceId.value, true)
      syncPoll()
    }
  } finally {
    presetLoading.value = false
  }
}

onMounted(async () => {
  if (!kind.value) {
    router.replace('/workspace/sources')
    return
  }

  if (workspaceStore.workspaces.length === 0) {
    await handleFetchWorkspaces()
  }

  await workspaceStore.resolveCurrentRole()
  await load()
})

onUnmounted(stopPoll)
</script>

<style scoped>
.source-detail__back {
  margin-bottom: 12px;
  padding-left: 0;
}

.source-detail__header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 20px;
}

.source-detail__title {
  margin: 0 0 8px;
  font-size: 1.75rem;
  color: #1c1917;
}

.source-detail__subtitle,
.source-detail__note {
  margin: 0;
  color: #78716c;
  line-height: 1.5;
}

.source-detail__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
}

.source-detail__error {
  margin: 0 0 16px;
  padding: 12px 14px;
  border-radius: 10px;
  background: #fef2f2;
  color: #b91c1c;
}

.source-detail__facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.source-detail__facts div {
  padding: 12px 14px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
  background: #fff;
}

.source-detail__facts span {
  display: block;
  margin-bottom: 4px;
  color: #78716c;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.source-detail__facts a {
  color: #15803d;
}

.source-detail__section-title {
  margin: 8px 0 12px;
  font-size: 1.125rem;
  color: #1c1917;
}

.source-detail__reparse {
  margin-bottom: 16px;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
}

.source-detail__reparse h2 {
  margin: 0 0 12px;
  font-size: 1rem;
  color: #1c1917;
}

.source-detail__reparse-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 800px) {
  .source-detail__header,
  .source-detail__facts,
  .source-detail__reparse-fields {
    display: flex;
    flex-direction: column;
  }

  .source-detail__actions,
  .source-detail__actions .v-btn {
    width: 100%;
  }

  .source-detail__title {
    font-size: 1.375rem;
  }
}
</style>
