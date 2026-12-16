/** Every action string passed to `log_action` on sowline_back `JI-100-deploy-and-operations`. */
const ACTION_LABELS: Record<string, string> = {
  'auth.register': 'Регистрация',
  'auth.verify_email': 'Подтверждение почты',
  'auth.login': 'Вход',
  'auth.logout': 'Выход',
  'auth.password_reset_requested': 'Запрос сброса пароля',
  'auth.password_reset_confirmed': 'Пароль изменён',
  'profile.update': 'Изменение профиля',
  'workspace.create': 'Создание workspace',
  'workspace.update': 'Изменение workspace',
  'workspace.delete': 'Удаление workspace',
  'invite.create': 'Приглашение участника',
  'invite.accept': 'Принятие приглашения',
  'import_template.create': 'Создание шаблона',
  'import_template.update': 'Изменение шаблона',
  'import_template.deactivate': 'Отключение шаблона',
  'import_template.copy': 'Копирование шаблона',
  'import_template.share': 'Публикация шаблона в библиотеке',
  'import_template.unshare': 'Снятие шаблона с библиотеки',
  'import_template.fork': 'Копия шаблона из библиотеки',
  'import_template.version.create': 'Новая версия шаблона',
  'import_template.version.update': 'Изменение черновика версии',
  'import_template.version.publish': 'Публикация версии шаблона',
  'import_template.version.archive': 'Архивация версии шаблона',
  'import_template.rules.replace': 'Замена правил шаблона',
  'import_template.review.submit': 'Отправка версии на проверку',
  'import_template.review.approved': 'Версия шаблона одобрена',
  'import_template.review.rejected': 'Версия шаблона отклонена',
  'import_template.review.comment': 'Комментарий к проверке шаблона',
  'lookup_table.create': 'Создание справочника',
  'lookup_table.update': 'Изменение справочника',
  'lookup_table.deactivate': 'Отключение справочника',
  'import_job.dry_run.requested': 'Запрос предпросмотра',
  'import_job.publish.requested': 'Запрос публикации',
  'import_job.cancel': 'Отмена прогона',
  'jira_connection.create': 'Создание подключения Jira',
  'jira_connection.update': 'Изменение подключения Jira',
  'jira_connection.deactivate': 'Отключение подключения Jira',
  'jira_connection.test.success': 'Проверка подключения Jira прошла',
  'jira_connection.test.failed': 'Проверка подключения Jira не прошла',
  'jira_metadata.sync.requested': 'Запрос синхронизации метаданных Jira',
  'jira_metadata.sync.succeeded': 'Метаданные Jira синхронизированы',
  'jira_metadata.sync.failed': 'Ошибка синхронизации метаданных Jira',
  'source_file.upload': 'Загрузка файла',
  'source_file.deactivate': 'Отключение файла',
  'source_file.reparse.requested': 'Повторный разбор файла',
  'source_file.parse.succeeded': 'Файл разобран',
  'source_file.parse.failed': 'Ошибка разбора файла',
  'google_sheet_source.create': 'Подключение Google Sheets',
  'google_sheet_source.deactivate': 'Отключение Google Sheets',
  'google_sheet_source.refresh.requested': 'Запрос обновления Google Sheets',
  'google_sheet_source.snapshot.succeeded': 'Снимок Google Sheets создан',
  'google_sheet_source.snapshot.failed': 'Ошибка снимка Google Sheets',
  'source_preset.create': 'Создание пресета источника',
  'source_preset.update': 'Изменение пресета источника',
  'source_preset.deactivate': 'Отключение пресета источника',
  'source_preset.apply': 'Применение пресета',
  'source_preset.apply.failed': 'Ошибка применения пресета',
  'source_snapshot.created': 'Создание снимка источника',
  'source_snapshot.cleanup': 'Очистка снимка источника',
  'source_refresh_run.succeeded': 'Успешное обновление источника',
  'source_refresh_run.failed': 'Ошибка обновления источника',
  'celery.task.failed': 'Сбой фоновой задачи',
  'celery.ping.succeeded': 'Проверка очереди прошла',
  'readiness.check.failed': 'Проверка готовности не прошла',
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
