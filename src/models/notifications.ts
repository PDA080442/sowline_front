import type { AppNotification } from '@/types'

export const NOTIFICATION_KINDS = [
  'import_job.finished',
  'import_job.dry_run.finished',
  'jira_connection.failed',
  'workspace.invite',
  'critical.failure',
] as const

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number]

const KIND_LABELS: Record<string, string> = {
  'import_job.finished': 'Публикация завершена',
  'import_job.dry_run.finished': 'Предпросмотр завершён',
  'jira_connection.failed': 'Ошибка подключения Jira',
  'workspace.invite': 'Приглашение в workspace',
  'critical.failure': 'Критический сбой',
}

export interface KindChannel {
  email: boolean
  in_app: boolean
}

export interface NotificationPreferences {
  email_enabled: boolean
  in_app_enabled: boolean
  kinds: Record<NotificationKind, KindChannel>
}

export const defaultNotificationPreferences = (): NotificationPreferences => ({
  email_enabled: true,
  in_app_enabled: true,
  kinds: {
    'import_job.finished': { email: true, in_app: true },
    'import_job.dry_run.finished': { email: true, in_app: true },
    'jira_connection.failed': { email: true, in_app: true },
    'workspace.invite': { email: true, in_app: true },
    'critical.failure': { email: true, in_app: true },
  },
})

export const getNotificationKindLabel = (kind: string) => KIND_LABELS[kind] ?? kind

const STATUS_TITLE: Record<string, string> = {
  succeeded: 'успешно',
  failed: 'ошибка',
  partial: 'частично',
  cancelled: 'отменено',
}

const payloadStatus = (payload: Record<string, unknown> | undefined) =>
  typeof payload?.status === 'string' ? payload.status : ''

/** Russian title from the notice kind. The server title is only the fallback. */
export const notificationTitle = (note: Pick<AppNotification, 'kind' | 'title' | 'payload'>) => {
  const status = STATUS_TITLE[payloadStatus(note.payload)]
  const server = note.title?.trim() ?? ''
  const failed = payloadStatus(note.payload) === 'failed' || /fail/i.test(server)

  if (note.kind === 'import_job.dry_run.finished') {
    return status ? `Предпросмотр: ${status}` : 'Предпросмотр завершён'
  }
  if (note.kind === 'import_job.finished') {
    return failed ? 'Публикация не удалась' : status ? `Публикация: ${status}` : 'Публикация завершена'
  }
  if (note.kind === 'critical.failure') {
    if (/dry/i.test(server)) return 'Предпросмотр не удался'
    if (/publish/i.test(server)) return 'Публикация не удалась'
    return 'Критический сбой'
  }
  if (note.kind === 'jira_connection.failed') return 'Ошибка подключения Jira'
  if (note.kind === 'workspace.invite') return 'Приглашение в workspace'
  return server || getNotificationKindLabel(note.kind)
}

const STATUS_BODY: Record<string, string> = {
  succeeded: 'успешно',
  failed: 'с ошибкой',
  partial: 'частично',
  cancelled: 'после отмены',
}

const payloadText = (payload: Record<string, unknown> | undefined, key: string) =>
  typeof payload?.[key] === 'string' ? payload[key] : ''

const ROLE_RU: Record<string, string> = {
  owner: 'владельца',
  admin: 'администратора',
  editor: 'редактора',
  viewer: 'наблюдателя',
}

/** Russian body from the notice kind. The server body is only the fallback. */
export const notificationBody = (note: Pick<AppNotification, 'kind' | 'title' | 'body' | 'payload'>) => {
  const status = payloadStatus(note.payload)
  const how = STATUS_BODY[status]
  const serverTitle = note.title ?? ''
  const failed = status === 'failed' || /fail/i.test(serverTitle)

  if (note.kind === 'import_job.dry_run.finished') {
    return how ? `Предпросмотр завершился ${how}.` : 'Предпросмотр завершён.'
  }
  if (note.kind === 'import_job.finished') {
    return failed ? 'Публикация завершилась с ошибкой.' : how ? `Публикация завершилась ${how}.` : 'Публикация завершена.'
  }
  if (note.kind === 'critical.failure') {
    if (/dry/i.test(serverTitle)) return 'Прогон предпросмотра завершился с ошибкой.'
    if (/publish/i.test(serverTitle)) return 'Публикация завершилась с ошибкой.'
    return 'Произошёл критический сбой.'
  }
  if (note.kind === 'jira_connection.failed') {
    return 'Не удалось связаться с подключением Jira.'
  }
  if (note.kind === 'workspace.invite') {
    const workspace = payloadText(note.payload, 'workspace_name')
    const role = ROLE_RU[payloadText(note.payload, 'role')] ?? ''
    const where = workspace ? ` «${workspace}»` : ''
    const asRole = role ? ` с ролью ${role}` : ''
    return `Вас пригласили в workspace${where}${asRole}.`
  }
  return note.body?.trim() || ''
}

const asId = (value: unknown) => (typeof value === 'string' && value ? value : '')

export const notificationLink = (note: Pick<AppNotification, 'kind' | 'payload'>): string => {
  const payload = note.payload ?? {}
  const jobId = asId(payload.job_id) || asId(payload.import_job_id)
  const templateId = asId(payload.template_id)
  const connectionId = asId(payload.connection_id) || asId(payload.jira_connection_id)

  if (note.kind === 'jira_connection.failed') {
    return connectionId ? `/workspace/jira/${connectionId}` : '/workspace/jira'
  }
  if (note.kind === 'workspace.invite') return '/workspace/members'
  if (jobId) return `/workspace/imports/${jobId}`
  if (templateId) return `/workspace/templates/${templateId}`
  if (note.kind === 'critical.failure') return '/workspace/history'
  return ''
}
