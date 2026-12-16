const ACTION_LABELS: Record<string, string> = {
  'import_template.create': 'Создание шаблона',
  'import_template.update': 'Изменение шаблона',
  'import_template.publish': 'Публикация шаблона',
  'import_template.archive': 'Архивация шаблона',
  'import_job.dry_run.requested': 'Запрос предпросмотра',
  'import_job.dry_run.finished': 'Завершение предпросмотра',
  'import_job.publish.requested': 'Запрос публикации',
  'import_job.publish.finished': 'Завершение публикации',
  'import_job.cancel.requested': 'Отмена прогона',
  'jira_connection.create': 'Создание подключения Jira',
  'jira_connection.update': 'Изменение подключения Jira',
  'jira_connection.test': 'Проверка подключения Jira',
  'workspace.create': 'Создание workspace',
  'workspace.update': 'Изменение workspace',
  'workspace.member.invite': 'Приглашение участника',
  'workspace.member.remove': 'Удаление участника',
  'source_snapshot.created': 'Создание снимка источника',
  'source_snapshot.cleanup': 'Очистка снимка источника',
  'source_refresh_run.succeeded': 'Успешное обновление источника',
  'source_refresh_run.failed': 'Ошибка обновления источника',
}

const ENTITY_LABELS: Record<string, string> = {
  import_template: 'Шаблон',
  import_job: 'Прогон',
  jira_connection: 'Подключение Jira',
  workspace: 'Workspace',
  source_file: 'Файл',
  google_sheet_source: 'Таблица Google',
  source_snapshot: 'Снимок',
  source_refresh_run: 'Обновление источника',
}

export const auditActionLabel = (action: string) => ACTION_LABELS[action] ?? action

export const auditEntityTypeLabel = (entityType: string) => ENTITY_LABELS[entityType] ?? entityType

export const shortId = (value: string) => (value.length > 8 ? `${value.slice(0, 8)}…` : value)

export const auditEntityLink = (entityType: string, entityId: string) => {
  if (!entityId) return ''
  if (entityType === 'import_template') return `/workspace/templates/${entityId}`
  if (entityType === 'import_job') return `/workspace/imports/${entityId}`
  if (entityType === 'jira_connection') return `/workspace/jira/${entityId}`
  if (entityType === 'source_file') return `/workspace/sources/files/${entityId}`
  if (entityType === 'google_sheet_source') return `/workspace/sources/google/${entityId}`
  return ''
}

const payloadName = (payload: Record<string, unknown>) => {
  for (const key of ['name', 'template_name', 'email', 'title']) {
    const value = payload[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

export const auditEntityName = (
  entityType: string,
  entityId: string,
  payload: Record<string, unknown>,
  names: Record<string, string>,
) => names[entityId] || payloadName(payload) || `${auditEntityTypeLabel(entityType)} ${shortId(entityId)}`
