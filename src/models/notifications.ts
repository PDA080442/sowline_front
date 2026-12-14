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
