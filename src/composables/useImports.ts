import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { isApiRequestError } from '@/api/client'
import { useImportsApi } from '@/composables/Requests'
import { useAppNotify } from '@/composables/useAppNotify'
import { useWorkspaceStore } from '@/stores/workspace'
import type {
  ImportJob,
  ImportJobCreate,
  DuplicateReport,
  ImportJobProgress,
  ImportRow,
  PublishWindow,
  ImportSchedule,
  ImportScheduleCreate,
  PublishDiff,
  ImportValidationError,
  PublishPlanItem,
  PublishStrategy,
} from '@/types'
import { applyApiError } from '@/utils/apiErrors'

export const useImports = () => {
  const router = useRouter()
  const workspaceStore = useWorkspaceStore()
  const importsApi = useImportsApi()
  const { showSuccess, showError } = useAppNotify()

  const jobs = ref<ImportJob[]>([])
  const schedules = ref<ImportSchedule[]>([])
  const job = ref<ImportJob | null>(null)
  const rows = ref<ImportRow[]>([])
  const plan = ref<PublishPlanItem[]>([])
  const errors = ref<ImportValidationError[]>([])
  const progress = ref<ImportJobProgress | null>(null)
  const diff = ref<PublishDiff | null>(null)
  const duplicates = ref<DuplicateReport | null>(null)
  const windows = ref<PublishWindow[]>([])
  const loading = ref(false)
  const detailLoading = ref(false)
  const error = ref('')
  const detailError = ref('')

  const workspaceId = () => workspaceStore.currentWorkspaceId

  const redirectIfMissing = (err: unknown) => {
    if (isApiRequestError(err) && (err.status === 404 || err.body.code === 'NOT_FOUND')) {
      router.push('/forbidden')
      return true
    }
    return false
  }

  const report = (err: unknown, fallback: string) => {
    if (isApiRequestError(err) && (err.status === 403 || err.body.code === 'FORBIDDEN')) {
      showError(err.body.message || 'Недостаточно прав для этого действия')
      return
    }
    applyApiError(err, (message) => showError(message || fallback), () => undefined, fallback)
  }

  const handleFetchJobs = async () => {
    const id = workspaceId()
    if (!id) {
      error.value = 'Выберите workspace'
      return
    }
    error.value = ''
    loading.value = true
    try {
      jobs.value = await importsApi.listJobs(id)
    } catch (err) {
      if (!redirectIfMissing(err)) {
        applyApiError(err, (message) => {
          error.value = message
        }, () => undefined, 'Не удалось загрузить прогоны')
      }
    } finally {
      loading.value = false
    }
  }

  const handleFetchSchedules = async () => {
    const id = workspaceId()
    if (!id) {
      error.value = 'Выберите workspace'
      return
    }
    error.value = ''
    loading.value = true
    try {
      schedules.value = await importsApi.listSchedules(id)
    } catch (err) {
      if (!redirectIfMissing(err)) {
        applyApiError(err, (message) => {
          error.value = message
        }, () => undefined, 'Не удалось загрузить расписания')
      }
    } finally {
      loading.value = false
    }
  }

  const handleCreateSchedule = async (body: ImportScheduleCreate) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const created = await importsApi.createSchedule(id, body)
      schedules.value = [created, ...schedules.value]
      showSuccess('Расписание сохранено')
      return created
    } catch (err) {
      report(err, 'Не удалось сохранить расписание')
      return null
    }
  }

  const handleCreateDryRun = async (body: ImportJobCreate) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const created = await importsApi.createDryRun(id, body)
      showSuccess('Предпросмотр запущен')
      return created
    } catch (err) {
      report(err, 'Не удалось запустить предпросмотр')
      return null
    }
  }

  const handleFetchJob = async (jobId: string, silent = false) => {
    const id = workspaceId()
    if (!id) {
      detailError.value = 'Выберите workspace'
      return null
    }
    if (!silent) {
      detailError.value = ''
      detailLoading.value = true
    }
    try {
      const [nextJob, nextRows, nextPlan, nextErrors] = await Promise.all([
        importsApi.getJob(id, jobId),
        importsApi.listRows(id, jobId),
        importsApi.listPlan(id, jobId),
        importsApi.listErrors(id, jobId),
      ])
      job.value = nextJob
      rows.value = nextRows
      plan.value = nextPlan
      errors.value = nextErrors
      detailError.value = ''
      return nextJob
    } catch (err) {
      if (!silent) {
        if (isApiRequestError(err) && err.status === 404) detailError.value = 'Прогон не найден'
        else if (!redirectIfMissing(err)) {
          applyApiError(err, (message) => {
            detailError.value = message
          }, () => undefined, 'Не удалось загрузить прогон')
        }
      }
      return null
    } finally {
      detailLoading.value = false
    }
  }

  const handleFetchDiff = async (jobId: string) => {
    const id = workspaceId()
    if (!id) return null
    try {
      diff.value = await importsApi.getDiff(id, jobId)
      return diff.value
    } catch (err) {
      report(err, 'Не удалось загрузить diff')
      return null
    }
  }

  const handleFetchProgress = async (jobId: string) => {
    const id = workspaceId()
    if (!id) return null
    progress.value = await importsApi.getProgress(id, jobId)
    return progress.value
  }

  const handleCancel = async (jobId: string) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const cancelled = await importsApi.cancelJob(id, jobId)
      job.value = cancelled
      showSuccess('Прогон отменён')
      return cancelled
    } catch (err) {
      report(err, 'Не удалось отменить прогон')
      return null
    }
  }

  const handlePublish = async (
    jobId: string,
    strategy: PublishStrategy,
    sandboxProjectKey = '',
    blockDuplicates = false,
  ) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const published = await importsApi.publishJob(id, jobId, {
        strategy,
        sandbox_project_key: sandboxProjectKey,
        block_duplicates: blockDuplicates,
      })
      showSuccess(sandboxProjectKey ? 'Публикация в sandbox запущена' : 'Публикация запущена')
      return published
    } catch (err) {
      if (isApiRequestError(err) && err.body.code === 'PUBLISH_WINDOW_CLOSED') {
        const windowMessage = err.body.fieldErrors.window?.[0]
        showError(windowMessage ? `${err.body.message} ${windowMessage}` : err.body.message)
        return null
      }
      report(err, 'Не удалось запустить публикацию')
      return null
    }
  }

  const handleFetchDuplicates = async (jobId: string) => {
    const id = workspaceId()
    if (!id) return null
    try {
      duplicates.value = await importsApi.getDuplicates(id, jobId)
      return duplicates.value
    } catch (err) {
      report(err, 'Не удалось проверить дубли')
      return null
    }
  }

  const handleFetchWindows = async () => {
    const id = workspaceId()
    if (!id) return
    windows.value = await importsApi.listWindows(id)
  }

  const handleCreateWindow = async (body: Omit<PublishWindow, 'id'>) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const created = await importsApi.createWindow(id, body)
      windows.value = [created, ...windows.value]
      showSuccess('Окно публикации сохранено')
      return created
    } catch (err) {
      report(err, 'Не удалось сохранить окно')
      return null
    }
  }

  const handleRerun = async (jobId: string, body: { failed_only?: boolean; plan_item_ids?: string[] }) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const created = await importsApi.rerunJob(id, jobId, body)
      showSuccess('Повторный запуск создан')
      return created
    } catch (err) {
      report(err, 'Не удалось повторить запуск')
      return null
    }
  }

  return {
    jobs,
    schedules,
    job,
    rows,
    plan,
    errors,
    progress,
    diff,
    duplicates,
    windows,
    loading,
    detailLoading,
    error,
    detailError,
    handleFetchJobs,
    handleFetchSchedules,
    handleCreateSchedule,
    handleCreateDryRun,
    handleFetchJob,
    handleFetchDiff,
    handleFetchProgress,
    handleCancel,
    handlePublish,
    handleFetchDuplicates,
    handleFetchWindows,
    handleCreateWindow,
    handleRerun,
  }
}
