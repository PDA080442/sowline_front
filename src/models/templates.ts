import type {
  MappingSourceKind,
  MappingWrite,
  RuleWrite,
  TemplateRule,
  TemplateVersionStatus,
} from '@/types'

export const MAPPING_SOURCE_KINDS: Array<{ value: MappingSourceKind; title: string }> = [
  { value: 'column', title: 'Колонка' },
  { value: 'constant', title: 'Константа' },
  { value: 'concat', title: 'Склейка колонок' },
  { value: 'default', title: 'Колонка или значение по умолчанию' },
  { value: 'fallback', title: 'Первая непустая колонка' },
  { value: 'enum_mapping', title: 'Словарь значений' },
  { value: 'lookup', title: 'Lookup-таблица' },
  { value: 'pipeline', title: 'Цепочка преобразований' },
]

const STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик',
  in_review: 'На ревью',
  published: 'Опубликован',
  archived: 'Архив',
}

export interface MappingDraft {
  jiraFieldKey: string
  jiraFieldName: string
  sourceKind: MappingSourceKind
  column: string
  value: string
  columnsText: string
  separator: string
  pairsText: string
  lookupTableId: string
  pipelineText: string
}

export interface RuleDraft {
  clientKey: string
  name: string
  issueTypeId: string
  issueTypeName: string
  parentClientKey: string
  keyColumn: string
  parentColumn: string
  filterMode: 'all' | 'equals'
  filterColumn: string
  filterEquals: string
  mappings: MappingDraft[]
}

export const newClientKey = () =>
  globalThis.crypto?.randomUUID?.() ?? `rule-${Date.now()}-${Math.random().toString(16).slice(2)}`

export const emptyMapping = (): MappingDraft => ({
  jiraFieldKey: '',
  jiraFieldName: '',
  sourceKind: 'column',
  column: '',
  value: '',
  columnsText: '',
  separator: ' ',
  pairsText: '',
  lookupTableId: '',
  pipelineText: '',
})

export const emptyRule = (): RuleDraft => ({
  clientKey: newClientKey(),
  name: '',
  issueTypeId: '',
  issueTypeName: '',
  parentClientKey: '',
  keyColumn: '',
  parentColumn: '',
  filterMode: 'all',
  filterColumn: '',
  filterEquals: '',
  mappings: [],
})

export const getVersionStatusLabel = (status: string) => STATUS_LABELS[status] ?? status

export const getVersionStatusColor = (status: string) => {
  if (status === 'published') return 'success'
  if (status === 'in_review') return 'info'
  if (status === 'archived') return 'grey'
  if (status === 'draft') return 'warning'
  return 'grey'
}

export const isDraftStatus = (status: TemplateVersionStatus | string) => status === 'draft'

const splitColumns = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const parsePairs = (value: string): Record<string, string> => {
  const result: Record<string, string> = {}

  for (const line of value.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || !trimmed.includes('=')) continue
    const index = trimmed.indexOf('=')
    const key = trimmed.slice(0, index).trim()
    const mapped = trimmed.slice(index + 1).trim()
    if (key) result[key] = mapped
  }

  return result
}

export const pairsToText = (value: unknown) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''

  return Object.entries(value as Record<string, unknown>)
    .map(([key, mapped]) => `${key}=${mapped ?? ''}`)
    .join('\n')
}

export const mappingConfig = (mapping: MappingDraft): Record<string, unknown> => {
  if (mapping.sourceKind === 'column') return { column: mapping.column.trim() }
  if (mapping.sourceKind === 'constant') return { value: mapping.value }
  if (mapping.sourceKind === 'concat') {
    return { columns: splitColumns(mapping.columnsText), separator: mapping.separator }
  }
  if (mapping.sourceKind === 'fallback') return { columns: splitColumns(mapping.columnsText) }
  if (mapping.sourceKind === 'default') {
    return { column: mapping.column.trim(), value: mapping.value }
  }
  if (mapping.sourceKind === 'enum_mapping') {
    return { column: mapping.column.trim(), mapping: parsePairs(mapping.pairsText) }
  }
  if (mapping.sourceKind === 'lookup') {
    const config: Record<string, unknown> = { column: mapping.column.trim() }
    if (mapping.lookupTableId) config.lookup_table_id = mapping.lookupTableId
    else config.table = parsePairs(mapping.pairsText)
    return config
  }

  try {
    const pipeline = JSON.parse(mapping.pipelineText || '[]') as unknown
    return { pipeline }
  } catch {
    return { pipeline: [] }
  }
}

export const mappingFromApi = (mapping: {
  jira_field_key: string
  jira_field_name: string
  source_kind: string
  config: Record<string, unknown>
}): MappingDraft => {
  const config = mapping.config ?? {}
  const columns = Array.isArray(config.columns) ? config.columns.map(String).join(', ') : ''
  const kind = (
    MAPPING_SOURCE_KINDS.some((item) => item.value === mapping.source_kind)
      ? mapping.source_kind
      : 'column'
  ) as MappingSourceKind

  return {
    jiraFieldKey: mapping.jira_field_key,
    jiraFieldName: mapping.jira_field_name,
    sourceKind: kind,
    column: typeof config.column === 'string' ? config.column : '',
    value: typeof config.value === 'string' ? config.value : '',
    columnsText: columns,
    separator: typeof config.separator === 'string' ? config.separator : ' ',
    pairsText: pairsToText(config.mapping ?? config.table),
    lookupTableId: typeof config.lookup_table_id === 'string' ? config.lookup_table_id : '',
    pipelineText: Array.isArray(config.pipeline) ? JSON.stringify(config.pipeline, null, 2) : '',
  }
}

export const rulesFromApi = (rules: TemplateRule[]): RuleDraft[] => {
  const ordered = [...rules].sort((left, right) => left.position - right.position)

  return ordered.map((rule) => {
    const filter = rule.row_filter ?? {}
    const equalsMode = filter.match !== 'all' && typeof filter.column === 'string'

    return {
      clientKey: rule.id,
      name: rule.name,
      issueTypeId: rule.issue_type_id,
      issueTypeName: rule.issue_type_name,
      parentClientKey: rule.parent_rule_id ?? '',
      keyColumn: rule.key_column,
      parentColumn: rule.parent_column,
      filterMode: equalsMode ? 'equals' : 'all',
      filterColumn: equalsMode ? String(filter.column) : '',
      filterEquals: equalsMode ? String(filter.equals ?? '') : '',
      mappings: [...rule.mappings]
        .sort((left, right) => left.position - right.position)
        .map(mappingFromApi),
    }
  })
}

export const rulesToPayload = (rules: RuleDraft[]): RuleWrite[] =>
  rules.map((rule, index) => ({
    client_key: rule.clientKey,
    name: rule.name.trim(),
    position: index,
    issue_type_id: rule.issueTypeId.trim(),
    issue_type_name: rule.issueTypeName.trim(),
    parent_client_key: rule.parentClientKey || null,
    key_column: rule.keyColumn.trim(),
    parent_column: rule.parentColumn.trim(),
    row_filter:
      rule.filterMode === 'equals'
        ? { column: rule.filterColumn.trim(), equals: rule.filterEquals }
        : { match: 'all' },
    mappings: rule.mappings.map(
      (mapping, mappingIndex): MappingWrite => ({
        jira_field_key: mapping.jiraFieldKey.trim(),
        jira_field_name: mapping.jiraFieldName.trim(),
        source_kind: mapping.sourceKind,
        config: mappingConfig(mapping),
        position: mappingIndex,
      }),
    ),
  }))

export const validateRuleDrafts = (rules: RuleDraft[]): Record<string, string> => {
  const errors: Record<string, string> = {}

  if (rules.length === 0) {
    errors.rules = 'Добавьте хотя бы одно правило'
    return errors
  }

  const keys = new Set<string>()

  rules.forEach((rule, index) => {
    if (!rule.name.trim()) errors[`rules.${index}.name`] = 'Укажите название правила'
    if (!rule.issueTypeId.trim()) errors[`rules.${index}.issueTypeId`] = 'Выберите тип задачи'
    if (keys.has(rule.clientKey))
      errors[`rules.${index}.clientKey`] = 'Ключ правила должен быть уникальным'
    keys.add(rule.clientKey)

    if (rule.parentClientKey && rule.parentClientKey === rule.clientKey) {
      errors[`rules.${index}.parentClientKey`] = 'Правило не может быть родителем само себе'
    }

    if (rule.filterMode === 'equals' && !rule.filterColumn.trim()) {
      errors[`rules.${index}.filterColumn`] = 'Укажите колонку фильтра'
    }

    const fields = new Set<string>()
    rule.mappings.forEach((mapping, mappingIndex) => {
      const field = mapping.jiraFieldKey.trim()
      if (!field) {
        errors[`rules.${index}.mappings.${mappingIndex}.field`] = 'Выберите поле Jira'
        return
      }
      if (fields.has(field)) {
        errors[`rules.${index}.mappings.${mappingIndex}.field`] = 'Поле уже сопоставлено'
      }
      fields.add(field)
      const config = mappingConfig(mapping)
      if (mapping.sourceKind === 'column' && !config.column) {
        errors[`rules.${index}.mappings.${mappingIndex}.config`] = 'Укажите колонку'
      }
      if (mapping.sourceKind === 'pipeline') {
        const pipeline = config.pipeline
        if (!Array.isArray(pipeline) || pipeline.length === 0) {
          errors[`rules.${index}.mappings.${mappingIndex}.config`] =
            'Pipeline должен быть непустым JSON-массивом'
        }
      }
    })
  })

  return errors
}
