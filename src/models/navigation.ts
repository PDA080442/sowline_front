export interface Crumb {
  title: string
  to?: string
}

const TITLES: Array<[prefix: string, title: string, crumbs: Crumb[]]> = [
  ['/workspace/imports/schedules', 'Расписания', [{ title: 'Импорты', to: '/workspace/imports' }, { title: 'Расписания' }]],
  ['/workspace/imports/', 'Прогон', [{ title: 'Импорты', to: '/workspace/imports' }, { title: 'Прогон' }]],
  ['/workspace/imports', 'Импорты', [{ title: 'Импорты' }]],
  ['/workspace/templates/library', 'Библиотека', [{ title: 'Шаблоны', to: '/workspace/templates' }, { title: 'Библиотека' }]],
  ['/workspace/templates/', 'Шаблон', [{ title: 'Шаблоны', to: '/workspace/templates' }, { title: 'Конструктор' }]],
  ['/workspace/templates', 'Шаблоны', [{ title: 'Шаблоны' }]],
  ['/workspace/sources/', 'Источник', [{ title: 'Источники', to: '/workspace/sources' }, { title: 'Карточка' }]],
  ['/workspace/sources', 'Источники', [{ title: 'Источники' }]],
  ['/workspace/jira/', 'Подключение Jira', [{ title: 'Jira', to: '/workspace/jira' }, { title: 'Подключение' }]],
  ['/workspace/jira', 'Подключения Jira', [{ title: 'Jira' }]],
  ['/workspace/history', 'История', [{ title: 'История' }]],
  ['/workspace/audit', 'Журнал аудита', [{ title: 'История', to: '/workspace/history' }, { title: 'Аудит' }]],
  ['/workspace/sla', 'SLA', [{ title: 'SLA' }]],
  ['/workspace/members', 'Участники', [{ title: 'Участники' }]],
  ['/workspace/select', 'Workspace', [{ title: 'Workspace' }]],
  ['/notifications/preferences', 'Настройки уведомлений', [{ title: 'Уведомления', to: '/notifications' }, { title: 'Настройки' }]],
  ['/notifications', 'Уведомления', [{ title: 'Уведомления' }]],
  ['/', 'Дашборд', [{ title: 'Дашборд' }]],
]

export const navigationFor = (path: string) => {
  const match = TITLES.find(([prefix]) => (prefix === '/' ? path === '/' : path.startsWith(prefix)))
  if (!match) return { title: 'Sowline', crumbs: [{ title: 'Sowline' }] }
  return { title: match[1], crumbs: match[2] }
}
