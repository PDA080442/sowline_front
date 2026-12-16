export type DashboardStatTone = 'total' | 'success' | 'error' | 'progress'
export type DashboardStatusTone = 'success' | 'error' | 'progress'

export interface DashboardStat {
  label: string
  value: string
  tone: DashboardStatTone
  icon: string
}

export interface DashboardImport {
  id: string
  name: string
  status: string
  statusTone: DashboardStatusTone
  date: string
}

export interface DashboardErrorItem {
  id: string
  file: string
  message: string
  date: string
}

export interface DashboardChartBar {
  label: string
  value: number
}

export interface DashboardData {
  welcomeSubtitle: string
  stats: DashboardStat[]
  recentImports: DashboardImport[]
  recentErrors: DashboardErrorItem[]
  weeklyChart: DashboardChartBar[]
  chartMax: number
}

export interface DashboardJob {
  id: string
  kind: string
  status: string
  created_at: string
  error_message?: string
  template_name?: string
}

const monthPhrase = (count: number) => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} импорт за месяц`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} импорта за месяц`
  return `${count} импортов за месяц`
}

const statusTone = (status: string): DashboardStatusTone => {
  if (status === 'succeeded') return 'success'
  if (status === 'failed' || status === 'cancelled') return 'error'
  return 'progress'
}

const statusLabel = (status: string) =>
  ({
    queued: 'В очереди',
    running: 'Выполняется',
    succeeded: 'Готово',
    partial: 'Частично',
    failed: 'Ошибка',
    cancelled: 'Отменено',
  })[status] ?? status

const kindLabel = (kind: string) => (kind === 'publish' ? 'Публикация' : kind === 'dry_run' ? 'Предпросмотр' : kind)

const formatWhen = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const weekStart = (date: Date) => {
  const copy = new Date(date)
  const mondayOffset = (copy.getDay() + 6) % 7
  copy.setHours(0, 0, 0, 0)
  copy.setDate(copy.getDate() - mondayOffset)
  return copy
}

const weekLabel = (date: Date) =>
  date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', '')

export const buildDashboardFromJobs = (
  workspaceName: string | undefined,
  jobs: DashboardJob[],
  now = new Date(),
): DashboardData => {
  const monthJobs = jobs.filter((job) => {
    const created = new Date(job.created_at)
    return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth()
  })
  const recent = [...jobs].sort((left, right) => right.created_at.localeCompare(left.created_at))
  const weeks = Array.from({ length: 6 }, (_, index) => {
    const start = weekStart(now)
    start.setDate(start.getDate() - (5 - index) * 7)
    return start
  })
  const weeklyChart = weeks.map((start) => {
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    const value = jobs.filter((job) => {
      const created = new Date(job.created_at)
      return created >= start && created < end
    }).length
    return { label: weekLabel(start), value }
  })
  const chartMax = Math.max(4, ...weeklyChart.map((bar) => bar.value))
  const phrase = monthPhrase(monthJobs.length)
  const succeeded = jobs.filter((job) => job.status === 'succeeded').length
  const finished = jobs.filter((job) =>
    ['succeeded', 'failed', 'partial', 'cancelled'].includes(job.status),
  ).length
  const successRate = finished ? `${Math.round((succeeded / finished) * 100)}%` : '—'

  return {
    welcomeSubtitle: workspaceName ? `${workspaceName} · ${phrase}` : phrase,
    stats: [
      { label: 'Всего', value: String(jobs.length), tone: 'total', icon: 'mdi-database-outline' },
      { label: 'Доля успеха', value: successRate, tone: 'success', icon: 'mdi-chart-arc' },
      {
        label: 'Успешных',
        value: String(succeeded),
        tone: 'success',
        icon: 'mdi-check-circle-outline',
      },
      {
        label: 'Ошибок',
        value: String(jobs.filter((job) => job.status === 'failed').length),
        tone: 'error',
        icon: 'mdi-alert-outline',
      },
      {
        label: 'В процессе',
        value: String(jobs.filter((job) => job.status === 'queued' || job.status === 'running').length),
        tone: 'progress',
        icon: 'mdi-clock-outline',
      },
    ],
    recentImports: recent.slice(0, 6).map((job) => ({
      id: job.id,
      name: job.template_name ? `${job.template_name} · ${kindLabel(job.kind)}` : kindLabel(job.kind),
      status: statusLabel(job.status),
      statusTone: statusTone(job.status),
      date: formatWhen(job.created_at),
    })),
    recentErrors: recent
      .filter((job) => job.status === 'failed' && job.error_message)
      .slice(0, 5)
      .map((job) => ({
        id: job.id,
        file: job.template_name || kindLabel(job.kind),
        message: job.error_message || 'Ошибка',
        date: formatWhen(job.created_at),
      })),
    weeklyChart,
    chartMax,
  }
}

export const buildEmptyDashboardData = (workspaceName?: string): DashboardData =>
  buildDashboardFromJobs(workspaceName, [])
