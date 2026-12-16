import { describe, expect, it } from 'vitest'

import { auditActionLabel, auditEntityLink, auditEntityName, shortId } from '@/models/audit'
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import { columnCountLabel, rowCountLabel, sheetCountLabel } from '@/models/russian'
import { buildDashboardFromJobs } from '@/models/dashboard'
import { identityFromEmail } from '@/models/identity'
import { describeJobStage, displayProgressPercent, sourceRowsEmptyMessage } from '@/models/imports'
import { notificationBody, notificationTitle } from '@/models/notifications'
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
    expect(data.stats.find((stat) => stat.label === 'Доля успеха')?.value).toBe('50%')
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
    expect(describeJobStage('failed', 'queued', 'publish')).toBe('Ошибка публикации')
    expect(describeJobStage('failed', 'publish', 'publish')).toBe('Ошибка на этапе публикации')
    expect(describeJobStage('failed', 'done', 'dry_run')).toBe('Ошибка предпросмотра')
    expect(describeJobStage('failed', 'queued', '')).toBe('Ошибка')
    expect(displayProgressPercent('failed', 0, 0, 100)).toBe(0)
    expect(displayProgressPercent('succeeded', 2, 4, 0)).toBe(50)
    expect(sourceRowsEmptyMessage('failed', 0)).toContain('ошибкой')
    expect(sourceRowsEmptyMessage('failed', 2)).toContain('план')
  })
})

describe('audit and notices', () => {
  it('labels audit actions and links entities', () => {
    expect(auditActionLabel('import_template.version.publish')).toBe('Публикация версии шаблона')
    expect(auditActionLabel('import_template.rules.replace')).toBe('Замена правил шаблона')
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
    expect(
      notificationBody({
        kind: 'critical.failure',
        title: 'Import publish failed',
        body: 'Import job failed.',
        payload: {},
      }),
    ).toBe('Публикация завершилась с ошибкой.')
    expect(
      notificationBody({
        kind: 'import_job.dry_run.finished',
        title: 'Dry-run succeeded',
        body: 'Dry-run finished with status succeeded.',
        payload: { status: 'succeeded' },
      }),
    ).toBe('Предпросмотр завершился успешно.')
    expect(notificationBody({ kind: 'custom.note', title: '', body: 'Server body', payload: {} })).toBe(
      'Server body',
    )
  })

  it('translates known backend errors and keeps the original as a tooltip', () => {
    expect(localizeBackendMessage('Jira request failed.')).toBe('Запрос к Jira не выполнен.')
    expect(backendMessageTooltip('Jira request failed.')).toBe('Jira request failed.')
    expect(localizeBackendMessage('Something new')).toBe('Something new')
    expect(backendMessageTooltip('Something new')).toBeUndefined()
  })
})

describe('russian counts', () => {
  it('pluralizes sheets, rows, and columns', () => {
    expect(sheetCountLabel(1)).toBe('1 лист')
    expect(sheetCountLabel(2)).toBe('2 листа')
    expect(sheetCountLabel(5)).toBe('5 листов')
    expect(sheetCountLabel(11)).toBe('11 листов')
    expect(rowCountLabel(1)).toBe('1 строка')
    expect(columnCountLabel(21)).toBe('21 колонка')
  })
})

describe('publish windows', () => {
  it('uses Monday as day 0', () => {
    expect(formatWeekdays([0, 1, 2, 3, 4])).toBe('Пн, Вт, Ср, Чт, Пт')
  })
})
