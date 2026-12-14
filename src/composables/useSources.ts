import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { isApiRequestError } from '@/api/client'
import { useSourcesApi } from '@/composables/Requests'
import { useAppNotify } from '@/composables/useAppNotify'
import {
  routeKindToSourceType,
  validatePresetForm,
  type GoogleSheetFormValues,
  type PresetFormValues,
  type SourceFileFormValues,
  type SourceRouteKind,
} from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type {
  GoogleSheetSource,
  GoogleSheetSourceListItem,
  PresetSourceType,
  SourceFile,
  SourceFileListItem,
  SourcePresetListItem,
  SourceRefreshRun,
  SourceSnapshotListItem,
  SnapshotCompareResult,
} from '@/types'
import { applyApiError } from '@/utils/apiErrors'

export const useSources = () => {
  const router = useRouter()
  const workspaceStore = useWorkspaceStore()
  const sourcesApi = useSourcesApi()
  const { showSuccess, showError } = useAppNotify()

  const files = ref<SourceFileListItem[]>([])
  const googleSources = ref<GoogleSheetSourceListItem[]>([])
  const fileDetail = ref<SourceFile | null>(null)
  const googleDetail = ref<GoogleSheetSource | null>(null)
  const presets = ref<SourcePresetListItem[]>([])
  const refreshRuns = ref<SourceRefreshRun[]>([])
  const snapshots = ref<SourceSnapshotListItem[]>([])
  const compareResult = ref<SnapshotCompareResult | null>(null)

  const filesLoading = ref(false)
  const googleLoading = ref(false)
  const detailLoading = ref(false)
  const historyLoading = ref(false)
  const presetsLoading = ref(false)
  const filesError = ref('')
  const googleError = ref('')
  const detailError = ref('')
  const historyError = ref('')
  const presetsError = ref('')
  const fieldErrors = ref<Record<string, string>>({})

  const getWorkspaceId = () => workspaceStore.currentWorkspaceId

  const clearFieldErrors = () => {
    fieldErrors.value = {}
  }

  const redirectIfWorkspaceMissing = (err: unknown) => {
    if (!isApiRequestError(err)) {
      return false
    }

    if (err.status === 404 || err.body.code === 'NOT_FOUND') {
      router.push('/forbidden')
      return true
    }

    return false
  }

  const reportMutationError = (err: unknown, fallback: string) => {
    if (isApiRequestError(err)) {
      if (err.status === 403 || err.body.code === 'FORBIDDEN') {
        showError('Недостаточно прав для этого действия')
        return
      }

      if (err.status === 409 || err.body.code === 'PARSE_IN_PROGRESS') {
        showError(err.body.message || 'Операция уже выполняется')
        return
      }
    }

    applyApiError(
      err,
      (message) => {
        showError(message || fallback)
      },
      (errors) => {
        fieldErrors.value = errors
      },
      fallback,
    )
  }

  const handleFetchFiles = async (options?: { silent?: boolean }) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      filesError.value = 'Выберите workspace'
      return
    }

    if (!options?.silent) {
      filesError.value = ''
      filesLoading.value = true
    }

    try {
      files.value = await sourcesApi.listFiles(workspaceId)
      filesError.value = ''
    } catch (err) {
      if (!options?.silent && !redirectIfWorkspaceMissing(err)) {
        applyApiError(
          err,
          (message) => {
            filesError.value = message
          },
          () => undefined,
          'Не удалось загрузить файлы',
        )
      }
    } finally {
      filesLoading.value = false
    }
  }

  const handleFetchGoogle = async (options?: { silent?: boolean }) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      googleError.value = 'Выберите workspace'
      return
    }

    if (!options?.silent) {
      googleError.value = ''
      googleLoading.value = true
    }

    try {
      googleSources.value = await sourcesApi.listGoogleSheets(workspaceId)
      googleError.value = ''
    } catch (err) {
      if (!options?.silent && !redirectIfWorkspaceMissing(err)) {
        applyApiError(
          err,
          (message) => {
            googleError.value = message
          },
          () => undefined,
          'Не удалось загрузить Google Sheets',
        )
      }
    } finally {
      googleLoading.value = false
    }
  }

  const handleFetchDetail = async (kind: SourceRouteKind, sourceId: string, silent = false) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      detailError.value = 'Выберите workspace'
      return null
    }

    if (!silent) {
      detailError.value = ''
      detailLoading.value = true
    }

    try {
      if (kind === 'files') {
        fileDetail.value = await sourcesApi.getFile(workspaceId, sourceId)
        googleDetail.value = null
        detailError.value = ''
        return fileDetail.value
      }

      googleDetail.value = await sourcesApi.getGoogleSheet(workspaceId, sourceId)
      fileDetail.value = null
      detailError.value = ''
      return googleDetail.value
    } catch (err) {
      if (!silent) {
        if (isApiRequestError(err) && (err.status === 404 || err.body.code === 'NOT_FOUND')) {
          detailError.value = 'Источник не найден или недоступен в этом workspace'
        } else {
          applyApiError(
            err,
            (message) => {
              detailError.value = message
            },
            () => undefined,
            'Не удалось загрузить источник',
          )
        }
      }

      return null
    } finally {
      detailLoading.value = false
    }
  }

  const handleFetchHistory = async (kind: SourceRouteKind, sourceId: string) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return
    }

    historyError.value = ''
    historyLoading.value = true

    try {
      if (kind === 'files') {
        const [runs, snaps] = await Promise.all([
          sourcesApi.listFileRefreshRuns(workspaceId, sourceId),
          sourcesApi.listFileSnapshots(workspaceId, sourceId),
        ])
        refreshRuns.value = runs
        snapshots.value = snaps
      } else {
        const [runs, snaps] = await Promise.all([
          sourcesApi.listGoogleRefreshRuns(workspaceId, sourceId),
          sourcesApi.listGoogleSnapshots(workspaceId, sourceId),
        ])
        refreshRuns.value = runs
        snapshots.value = snaps
      }
    } catch (err) {
      applyApiError(
        err,
        (message) => {
          historyError.value = message
        },
        () => undefined,
        'Не удалось загрузить историю обновлений',
      )
    } finally {
      historyLoading.value = false
    }
  }

  const handleCompareSnapshots = async (kind: SourceRouteKind, sourceId: string) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return null
    }

    try {
      compareResult.value =
        kind === 'files'
          ? await sourcesApi.compareFileSnapshots(workspaceId, sourceId)
          : await sourcesApi.compareGoogleSnapshots(workspaceId, sourceId)
      return compareResult.value
    } catch (err) {
      reportMutationError(err, 'Не удалось сравнить снимки')
      return null
    }
  }

  const handleUploadFile = async (values: SourceFileFormValues) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId || !values.file) {
      return null
    }

    clearFieldErrors()

    try {
      const created = await sourcesApi.uploadFile(workspaceId, {
        file: values.file,
        name: values.name,
        delimiter: values.delimiter,
        encoding: values.encoding,
        presetId: values.presetId,
      })
      showSuccess('Файл загружен', 'Разбор запущен. Статус обновится автоматически.')
      return created
    } catch (err) {
      reportMutationError(err, 'Не удалось загрузить файл')
      return null
    }
  }

  const handleConnectGoogle = async (values: GoogleSheetFormValues) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return null
    }

    clearFieldErrors()

    try {
      const created = await sourcesApi.createGoogleSheet(workspaceId, {
        spreadsheet_url: values.spreadsheetUrl.trim(),
        name: values.name.trim() || undefined,
        worksheet_title: values.worksheetTitle.trim() || undefined,
        preset_id: values.presetId || undefined,
      })
      showSuccess('Таблица подключена', 'Снимок данных обновляется в фоне.')
      return created
    } catch (err) {
      reportMutationError(err, 'Не удалось подключить Google Sheets')
      return null
    }
  }

  const handleDeactivate = async (kind: SourceRouteKind, sourceId: string) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return false
    }

    try {
      if (kind === 'files') {
        await sourcesApi.deactivateFile(workspaceId, sourceId)
      } else {
        await sourcesApi.deactivateGoogleSheet(workspaceId, sourceId)
      }

      showSuccess('Источник удалён', 'Он больше не отображается в списке.')
      return true
    } catch (err) {
      reportMutationError(err, 'Не удалось удалить источник')
      return false
    }
  }

  const handleReparse = async (
    sourceId: string,
    body: { delimiter?: SourceFileFormValues['delimiter']; encoding?: string } = {},
  ) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return false
    }

    try {
      await sourcesApi.reparseFile(workspaceId, sourceId, {
        delimiter: body.delimiter || undefined,
        encoding: body.encoding || undefined,
      })
      showSuccess('Повторный разбор запущен')
      return true
    } catch (err) {
      reportMutationError(err, 'Не удалось запустить разбор')
      return false
    }
  }

  const handleRefreshGoogle = async (sourceId: string) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return false
    }

    try {
      await sourcesApi.refreshGoogleSheet(workspaceId, sourceId)
      showSuccess('Обновление запущено')
      return true
    } catch (err) {
      reportMutationError(err, 'Не удалось обновить таблицу')
      return false
    }
  }

  const handleFetchPresets = async (sourceType: PresetSourceType) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return
    }

    presetsError.value = ''
    presetsLoading.value = true

    try {
      presets.value = await sourcesApi.listPresets(workspaceId, sourceType)
    } catch (err) {
      if (!redirectIfWorkspaceMissing(err)) {
        applyApiError(
          err,
          (message) => {
            presetsError.value = message
          },
          () => undefined,
          'Не удалось загрузить пресеты',
        )
      }
    } finally {
      presetsLoading.value = false
    }
  }

  const handleCreatePreset = async (sourceType: PresetSourceType, values: PresetFormValues) => {
    const workspaceId = getWorkspaceId()
    const localErrors = validatePresetForm(values, sourceType)

    if (Object.keys(localErrors).length > 0) {
      fieldErrors.value = localErrors
      return null
    }

    if (!workspaceId) {
      return null
    }

    clearFieldErrors()

    const headerRow = values.headerRow.trim() ? Number(values.headerRow) : undefined

    try {
      const created = await sourcesApi.createPreset(workspaceId, {
        name: values.name.trim(),
        description: values.description.trim(),
        source_type: sourceType,
        settings: {
          delimiter: sourceType === 'file' ? values.delimiter || undefined : undefined,
          encoding: sourceType === 'file' ? values.encoding || undefined : undefined,
          header_row: headerRow,
        },
      })
      showSuccess('Пресет сохранён')
      presets.value = [created, ...presets.value]
      return created
    } catch (err) {
      reportMutationError(err, 'Не удалось сохранить пресет')
      return null
    }
  }

  const handleDeactivatePreset = async (presetId: string) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return false
    }

    try {
      await sourcesApi.deactivatePreset(workspaceId, presetId)
      presets.value = presets.value.filter((preset) => preset.id !== presetId)
      showSuccess('Пресет удалён')
      return true
    } catch (err) {
      reportMutationError(err, 'Не удалось удалить пресет')
      return false
    }
  }

  const handleApplyPreset = async (kind: SourceRouteKind, sourceId: string, presetId: string) => {
    const workspaceId = getWorkspaceId()

    if (!workspaceId) {
      return false
    }

    try {
      if (kind === 'files') {
        await sourcesApi.applyFilePreset(workspaceId, sourceId, presetId)
      } else {
        await sourcesApi.applyGooglePreset(workspaceId, sourceId, presetId)
      }

      showSuccess('Пресет применён', 'Источник обновляется с новыми настройками.')
      return true
    } catch (err) {
      reportMutationError(err, 'Не удалось применить пресет')
      return false
    }
  }

  return {
    files,
    googleSources,
    fileDetail,
    googleDetail,
    presets,
    refreshRuns,
    snapshots,
    compareResult,
    filesLoading,
    googleLoading,
    detailLoading,
    historyLoading,
    presetsLoading,
    filesError,
    googleError,
    detailError,
    historyError,
    presetsError,
    fieldErrors,
    clearFieldErrors,
    handleFetchFiles,
    handleFetchGoogle,
    handleFetchDetail,
    handleFetchHistory,
    handleCompareSnapshots,
    handleUploadFile,
    handleConnectGoogle,
    handleDeactivate,
    handleReparse,
    handleRefreshGoogle,
    handleFetchPresets,
    handleCreatePreset,
    handleDeactivatePreset,
    handleApplyPreset,
    routeKindToSourceType,
  }
}
