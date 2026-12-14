import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { isApiRequestError } from '@/api/client'
import { useTemplatesApi } from '@/composables/Requests'
import { useAppNotify } from '@/composables/useAppNotify'
import { rulesToPayload, validateRuleDrafts, type RuleDraft } from '@/models/templates'
import { useWorkspaceStore } from '@/stores/workspace'
import type {
  ConnectionFieldHints,
  ImportTemplate,
  ImportTemplateCreate,
  TemplateValidation,
  FieldCoverage,
  MigrationReport,
  PreviewRowResult,
  ReviewComment,
  TemplateVersion,
  TemplateVersionSummary,
  TransformCatalogItem,
  VersionCompare,
} from '@/types'
import { applyApiError } from '@/utils/apiErrors'

export const useTemplates = () => {
  const router = useRouter()
  const workspaceStore = useWorkspaceStore()
  const templatesApi = useTemplatesApi()
  const { showSuccess, showError } = useAppNotify()

  const templates = ref<ImportTemplate[]>([])
  const library = ref<ImportTemplate[]>([])
  const template = ref<ImportTemplate | null>(null)
  const versions = ref<TemplateVersionSummary[]>([])
  const version = ref<TemplateVersion | null>(null)
  const hints = ref<ConnectionFieldHints | null>(null)
  const catalog = ref<TransformCatalogItem[]>([])
  const validation = ref<TemplateValidation | null>(null)
  const comments = ref<ReviewComment[]>([])
  const compareResult = ref<VersionCompare | null>(null)
  const preview = ref<PreviewRowResult | null>(null)
  const coverage = ref<FieldCoverage | null>(null)
  const migration = ref<MigrationReport | null>(null)
  const migrationRequired = ref(false)
  const loading = ref(false)
  const detailLoading = ref(false)
  const error = ref('')
  const detailError = ref('')
  const fieldErrors = ref<Record<string, string>>({})

  const workspaceId = () => workspaceStore.currentWorkspaceId

  const redirectIfWorkspaceMissing = (err: unknown) => {
    if (isApiRequestError(err) && (err.status === 404 || err.body.code === 'NOT_FOUND')) {
      router.push('/forbidden')
      return true
    }
    return false
  }

  const reportMutation = (err: unknown, fallback: string) => {
    if (isApiRequestError(err)) {
      if (
        err.status === 403 ||
        err.body.code === 'FORBIDDEN' ||
        err.body.code === 'PUBLISH_REQUIRES_REVIEW'
      ) {
        showError(err.body.message || 'Недостаточно прав для этого действия')
        return
      }
    }
    applyApiError(
      err,
      (message) => showError(message || fallback),
      (errors) => {
        fieldErrors.value = errors
      },
      fallback,
    )
  }

  const handleFetchTemplates = async () => {
    const id = workspaceId()
    if (!id) {
      error.value = 'Выберите workspace'
      return
    }
    error.value = ''
    loading.value = true
    try {
      templates.value = await templatesApi.listTemplates(id)
    } catch (err) {
      if (!redirectIfWorkspaceMissing(err)) {
        applyApiError(
          err,
          (message) => {
            error.value = message
          },
          () => undefined,
          'Не удалось загрузить шаблоны',
        )
      }
    } finally {
      loading.value = false
    }
  }

  const handleCreateTemplate = async (body: ImportTemplateCreate) => {
    const id = workspaceId()
    if (!id) return null
    fieldErrors.value = {}
    try {
      const created = await templatesApi.createTemplate(id, body)
      showSuccess('Шаблон создан', 'Черновик можно заполнить правилами маппинга.')
      return created
    } catch (err) {
      reportMutation(err, 'Не удалось создать шаблон')
      return null
    }
  }

  const handleFetchTemplate = async (templateId: string) => {
    const id = workspaceId()
    if (!id) {
      detailError.value = 'Выберите workspace'
      return null
    }
    detailError.value = ''
    detailLoading.value = true
    try {
      template.value = await templatesApi.getTemplate(id, templateId)
      versions.value = await templatesApi.listVersions(id, templateId)
      const current =
        versions.value.find((item) => item.status === 'draft') ?? versions.value[0] ?? null
      version.value = current ? await templatesApi.getVersion(id, templateId, current.id) : null
      hints.value = template.value
        ? await templatesApi.fieldHints(id, template.value.jira_connection_id)
        : null
      catalog.value = await templatesApi.transformCatalog(id)
      return template.value
    } catch (err) {
      if (isApiRequestError(err) && err.status === 404) {
        detailError.value = 'Шаблон не найден в этом workspace'
      } else if (!redirectIfWorkspaceMissing(err)) {
        applyApiError(
          err,
          (message) => {
            detailError.value = message
          },
          () => undefined,
          'Не удалось загрузить шаблон',
        )
      }
      return null
    } finally {
      detailLoading.value = false
    }
  }

  const handleSelectVersion = async (versionId: string) => {
    const id = workspaceId()
    if (!id || !template.value) return null
    try {
      version.value = await templatesApi.getVersion(id, template.value.id, versionId)
      validation.value = null
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось открыть версию')
      return null
    }
  }

  const handleSaveRules = async (rules: RuleDraft[]) => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    const localErrors = validateRuleDrafts(rules)
    if (Object.keys(localErrors).length > 0) {
      fieldErrors.value = localErrors
      showError('Проверьте правила: есть незаполненные поля маппинга.')
      return null
    }
    fieldErrors.value = {}
    try {
      version.value = await templatesApi.replaceRules(
        id,
        template.value.id,
        version.value.id,
        rulesToPayload(rules),
      )
      showSuccess('Черновик сохранён')
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось сохранить правила')
      return null
    }
  }

  const handleValidate = async () => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      validation.value = await templatesApi.validateVersion(id, template.value.id, version.value.id)
      if (validation.value.valid) showSuccess('Шаблон прошёл проверку')
      else
        showError(
          `Есть замечания. Ошибок: ${validation.value.error_count}, предупреждений: ${validation.value.warning_count}.`,
        )
      return validation.value
    } catch (err) {
      reportMutation(err, 'Не удалось проверить шаблон')
      return null
    }
  }

  const handlePublish = async (confirmMigration = false) => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      version.value = await templatesApi.publishVersion(id, template.value.id, version.value.id, {
        confirm_migration: confirmMigration,
      })
      migrationRequired.value = false
      showSuccess('Версия опубликована')
      return version.value
    } catch (err) {
      if (isApiRequestError(err) && err.body.code === 'MIGRATION_CONFIRMATION_REQUIRED') {
        migrationRequired.value = true
        showError(err.body.message || 'Публикация требует подтверждения миграции')
        return null
      }
      reportMutation(err, 'Не удалось опубликовать версию')
      return null
    }
  }

  const handleSubmitReview = async () => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      version.value = await templatesApi.submitReview(id, template.value.id, version.value.id)
      showSuccess('Версия отправлена на ревью')
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось отправить на ревью')
      return null
    }
  }

  const handleFetchLibrary = async (params?: { q?: string; project_key?: string }) => {
    const id = workspaceId()
    if (!id) {
      error.value = 'Выберите workspace'
      return
    }
    error.value = ''
    loading.value = true
    try {
      library.value = await templatesApi.listLibrary(id, params)
    } catch (err) {
      if (!redirectIfWorkspaceMissing(err)) {
        applyApiError(err, (message) => {
          error.value = message
        }, () => undefined, 'Не удалось загрузить библиотеку')
      }
    } finally {
      loading.value = false
    }
  }

  const handleShare = async (templateId: string, body: { featured?: boolean; recommended?: boolean } = {}) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const updated = await templatesApi.shareTemplate(id, templateId, body)
      showSuccess('Шаблон опубликован в библиотеке')
      return updated
    } catch (err) {
      reportMutation(err, 'Не удалось открыть шаблон для команды')
      return null
    }
  }

  const handleUnshare = async (templateId: string) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const updated = await templatesApi.unshareTemplate(id, templateId)
      showSuccess('Шаблон убран из библиотеки')
      return updated
    } catch (err) {
      reportMutation(err, 'Не удалось убрать шаблон из библиотеки')
      return null
    }
  }

  const handleFork = async (templateId: string, name: string) => {
    const id = workspaceId()
    if (!id) return null
    try {
      const forked = await templatesApi.forkTemplate(id, templateId, name)
      showSuccess('Форк создан', 'Исходный шаблон не изменился.')
      return forked
    } catch (err) {
      reportMutation(err, 'Не удалось сделать форк')
      return null
    }
  }

  const handleCopy = async (
    templateId: string,
    body: { name: string; description?: string; jira_connection_id?: string },
  ) => {
    const id = workspaceId()
    if (!id) return null
    fieldErrors.value = {}
    try {
      const copied = await templatesApi.copyTemplate(id, templateId, body)
      showSuccess('Шаблон скопирован')
      return copied
    } catch (err) {
      reportMutation(err, 'Не удалось скопировать шаблон')
      return null
    }
  }

  const handleUpdateNote = async (note: string) => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      version.value = await templatesApi.updateVersionNote(
        id,
        template.value.id,
        version.value.id,
        note,
      )
      showSuccess('Заметка версии сохранена')
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось сохранить заметку')
      return null
    }
  }

  const handleReview = async (decision: 'approved' | 'rejected', comment: string) => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      version.value = await templatesApi.reviewVersion(id, template.value.id, version.value.id, {
        decision,
        comment,
      })
      showSuccess(
        decision === 'approved' ? 'Версия одобрена и опубликована' : 'Версия возвращена в черновик',
      )
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось сохранить решение ревью')
      return null
    }
  }

  const handleCreateVersion = async (note = '') => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      version.value = await templatesApi.createVersion(id, template.value.id, {
        note,
        source_version_id: version.value.id,
      })
      versions.value = await templatesApi.listVersions(id, template.value.id)
      showSuccess('Новый черновик создан')
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось создать версию')
      return null
    }
  }

  const handleFetchComments = async () => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return
    comments.value = await templatesApi.listComments(id, template.value.id, version.value.id)
  }

  const handleAddComment = async (body: string) => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      const created = await templatesApi.addComment(id, template.value.id, version.value.id, body)
      comments.value = [...comments.value, created]
      return created
    } catch (err) {
      reportMutation(err, 'Не удалось добавить комментарий')
      return null
    }
  }

  const handleMigration = async () => {
    const id = workspaceId()
    if (!id || !template.value) return null
    try {
      migration.value = await templatesApi.migrationReport(id, template.value.id)
      migrationRequired.value = migration.value.publish_blocked
      return migration.value
    } catch (err) {
      reportMutation(err, 'Не удалось построить отчёт миграции')
      return null
    }
  }

  const handleCoverage = async () => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      coverage.value = await templatesApi.coverage(id, template.value.id, version.value.id)
      return coverage.value
    } catch (err) {
      reportMutation(err, 'Не удалось построить отчёт покрытия')
      return null
    }
  }

  const handlePreviewRow = async (row: Record<string, string>, ruleId?: string) => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      preview.value = await templatesApi.previewRow(id, template.value.id, version.value.id, {
        row,
        rule_id: ruleId || undefined,
      })
      return preview.value
    } catch (err) {
      reportMutation(err, 'Не удалось построить preview строки')
      return null
    }
  }

  const handleCompare = async (left: string, right: string) => {
    const id = workspaceId()
    if (!id || !template.value) return null
    try {
      compareResult.value = await templatesApi.compareVersions(id, template.value.id, left, right)
      return compareResult.value
    } catch (err) {
      reportMutation(err, 'Не удалось сравнить версии')
      return null
    }
  }

  const handleArchive = async () => {
    const id = workspaceId()
    if (!id || !template.value || !version.value) return null
    try {
      version.value = await templatesApi.archiveVersion(id, template.value.id, version.value.id)
      showSuccess('Версия архивирована')
      return version.value
    } catch (err) {
      reportMutation(err, 'Не удалось архивировать версию')
      return null
    }
  }

  const handleDeactivate = async (templateId: string) => {
    const id = workspaceId()
    if (!id) return false
    try {
      await templatesApi.deactivateTemplate(id, templateId)
      templates.value = templates.value.filter((item) => item.id !== templateId)
      showSuccess('Шаблон удалён')
      return true
    } catch (err) {
      reportMutation(err, 'Не удалось удалить шаблон')
      return false
    }
  }

  return {
    templates,
    library,
    template,
    versions,
    version,
    hints,
    catalog,
    validation,
    comments,
    compareResult,
    preview,
    coverage,
    migration,
    migrationRequired,
    loading,
    detailLoading,
    error,
    detailError,
    fieldErrors,
    handleFetchTemplates,
    handleCreateTemplate,
    handleFetchTemplate,
    handleSelectVersion,
    handleSaveRules,
    handleValidate,
    handlePublish,
    handleSubmitReview,
    handleFetchLibrary,
    handleShare,
    handleUnshare,
    handleFork,
    handleCopy,
    handleUpdateNote,
    handleReview,
    handleCreateVersion,
    handleFetchComments,
    handleAddComment,
    handleMigration,
    handleCoverage,
    handlePreviewRow,
    handleCompare,
    handleArchive,
    handleDeactivate,
  }
}
