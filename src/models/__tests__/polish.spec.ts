import { describe, expect, it } from 'vitest'

import { auditActionLabel, auditEntityLink, auditEntityName, shortId } from '@/models/audit'
import { buildDashboardFromJobs } from '@/models/dashboard'
import { identityFromEmail } from '@/models/identity'
import { describeJobStage, displayProgressPercent, sourceRowsEmptyMessage } from '@/models/imports'
import { notificationTitle } from '@/models/notifications'
import { formatWeekdays } from '@/models/schedule'

describe('dashboard jobs', () => {
  it('counts the current month and lists real runs', () => {
    const data = buildDashboardFromJobs('Sowline Demo', [
      {
        id: 'job-1',
        kind: 'publish',
        status: 'failed',
        created_at: '2026-12-02T10:00:00Z',
        error_message: 'Jira rejected the issue',
        template_name: 'Backlog',
      },
      {
        id: 'job-2',
        kind: 'dry_run',
        status: 'succeeded',
        created_at: '2026-11-02T10:00:00Z',
      },
    ], new Date('2026-12-14T12:00:00Z'))

    expect(data.welcomeSubtitle).toBe('Sowline Demo · 1 импорт за месяц')
    expect(data.stats[0]?.value).toBe('2')
    expect(data.recentImports[0]?.id).toBe('job-1')
    expect(data.recentImports[0]?.name).toContain('Backlog')
    expect(data.recentErrors).toHaveLength(1)
  })

  it('stays empty only when there are no jobs', () => {
    const data = buildDashboardFromJobs('Sowline Demo', [])
    expect(data.stats[0]?.value).toBe('0')
    expect(data.recentImports).toHaveLength(0)
  })
})

describe('identity', () => {
  it('builds a name and initials from the account email', () => {
    expect(identityFromEmail('demo@sowline.local')).toEqual({ name: 'Demo', initials: 'DE' })
    expect(identityFromEmail('ivan.petrov@example.com').initials).toBe('IP')
  })
})

describe('failed job presentation', () => {
  it('names the stage a failed job stopped on and does not draw a full bar', () => {
    expect(describeJobStage('failed', 'queued', 'publish')).toBe('Ошибка в очереди')
    expect(describeJobStage('failed', 'publish', 'publish')).toBe('Ошибка · Публикация')
    expect(describeJobStage('failed', 'done', 'publish')).toBe('Ошибка публикации')
    expect(displayProgressPercent('failed', 0, 0, 100)).toBe(0)
    expect(displayProgressPercent('succeeded', 2, 4, 0)).toBe(50)
    expect(sourceRowsEmptyMessage('failed', 0)).toContain('ошибкой')
    expect(sourceRowsEmptyMessage('failed', 2)).toContain('план')
  })
})

describe('audit and notices', () => {
  it('labels audit actions and links entities', () => {
    expect(auditActionLabel('import_template.create')).toBe('Создание шаблона')
    expect(auditActionLabel('custom.action')).toBe('custom.action')
    expect(auditEntityLink('import_job', 'job-1')).toBe('/workspace/imports/job-1')
    expect(auditEntityName('import_template', 'tpl-1', {}, { 'tpl-1': 'Backlog' })).toBe('Backlog')
    expect(shortId('123456789abc')).toBe('12345678…')
  })

  it('localizes server notification titles by kind', () => {
    expect(
      notificationTitle({
        kind: 'import_job.dry_run.finished',
        title: 'Dry-run succeeded',
        payload: { status: 'succeeded' },
      }),
    ).toBe('Предпросмотр: успешно')
    expect(
      notificationTitle({
        kind: 'critical.failure',
        title: 'Import publish failed',
        payload: {},
      }),
    ).toBe('Публикация не удалась')
    expect(notificationTitle({ kind: 'custom.note', title: 'Server title', payload: {} })).toBe(
      'Server title',
    )
  })
})

describe('publish windows', () => {
  it('uses Monday as day 0', () => {
    expect(formatWeekdays([0, 1, 2, 3, 4])).toBe('Пн, Вт, Ср, Чт, Пт')
  })
})
