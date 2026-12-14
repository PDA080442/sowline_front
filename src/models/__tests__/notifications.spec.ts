import { describe, expect, it } from 'vitest'

import { getNotificationKindLabel, notificationLink } from '@/models/notifications'

describe('notification kinds', () => {
  it('labels the backend notice kinds', () => {
    expect(getNotificationKindLabel('import_job.dry_run.finished')).toBe('Предпросмотр завершён')
    expect(getNotificationKindLabel('jira_connection.failed')).toBe('Ошибка подключения Jira')
    expect(getNotificationKindLabel('workspace.invite')).toBe('Приглашение в workspace')
    expect(getNotificationKindLabel('critical.failure')).toBe('Критический сбой')
  })

  it('links each kind to the screen that can fix it', () => {
    expect(
      notificationLink({
        kind: 'import_job.finished',
        payload: { job_id: 'job-1' },
      }),
    ).toBe('/workspace/imports/job-1')
    expect(
      notificationLink({
        kind: 'import_job.dry_run.finished',
        payload: { import_job_id: 'dry-2' },
      }),
    ).toBe('/workspace/imports/dry-2')
    expect(notificationLink({ kind: 'jira_connection.failed', payload: {} })).toBe('/workspace/jira')
    expect(
      notificationLink({
        kind: 'jira_connection.failed',
        payload: { connection_id: 'conn-1' },
      }),
    ).toBe('/workspace/jira/conn-1')
    expect(notificationLink({ kind: 'workspace.invite', payload: {} })).toBe('/workspace/members')
    expect(notificationLink({ kind: 'critical.failure', payload: {} })).toBe('/workspace/history')
  })
})
