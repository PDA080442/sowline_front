import type { ImportJobStage, ImportValidationError, PublishPlanItem } from '@/types'

export const IMPORT_POLL_MS = 4000

export const JOB_STAGES: ImportJobStage[] = ['queued', 'load', 'map', 'validate', 'plan', 'publish', 'done']

const STATUS_LABELS: Record<string, string> = {
  queued: 'В очереди',
  running: 'Выполняется',
  succeeded: 'Готово',
  partial: 'Частично',
  failed: 'Ошибка',
  cancelled: 'Отменено',
  dry_run: 'Предпросмотр',
  publish: 'Публикация',
  planned: 'В плане',
  created: 'Создано',
  updated: 'Обновлено',
  skipped: 'Пропущено',
  create: 'Создать',
  update: 'Обновить',
  skip: 'Пропустить',
  upsert: 'Создать или обновить',
  ignore_conflicts: 'Игнорировать конфликты',
}

const STAGE_LABELS: Record<string, string> = {
  queued: 'Очередь',
  load: 'Чтение снимка',
  map: 'Маппинг',
  validate: 'Проверка',
  plan: 'План',
  publish: 'Публикация',
  done: 'Готово',
}

export const getImportLabel = (value: string) => STATUS_LABELS[value] ?? STAGE_LABELS[value] ?? value

export const getStageLabel = (stage: string) => STAGE_LABELS[stage] ?? stage

export const isJobActive = (status: string) => status === 'queued' || status === 'running'

const FAILED_STAGE: Record<string, string> = {
  load: 'Ошибка на этапе чтения снимка',
  map: 'Ошибка на этапе сопоставления',
  validate: 'Ошибка на этапе проверки',
  plan: 'Ошибка на этапе плана',
  publish: 'Ошибка на этапе публикации',
}

/** A failed job never uses queue wording. Queued or done means it failed as that job type. */
export const describeJobStage = (status: string, stage: string, kind = '') => {
  if (status === 'failed') {
    if (stage && FAILED_STAGE[stage]) return FAILED_STAGE[stage]
    if (kind === 'publish') return 'Ошибка публикации'
    if (kind === 'dry_run') return 'Ошибка предпросмотра'
    return 'Ошибка'
  }
  if (status === 'cancelled') return `Отменено · ${getStageLabel(stage || 'queued')}`
  return getStageLabel(stage)
}

/**
 * The progress API reports 100% for a terminal job whose total is still 0.
 * A failure that never started work is 0%, not a finished bar.
 */
export const displayProgressPercent = (
  status: string,
  current: number,
  total: number,
  reported = 0,
) => {
  if ((status === 'failed' || status === 'cancelled') && total <= 0) return 0
  if (total > 0) return Math.min(100, Math.round((current * 100) / total))
  return reported
}

export const sourceRowsEmptyMessage = (status: string, planCount: number) => {
  if (status === 'failed' || status === 'cancelled') {
    return planCount > 0
      ? 'Сопоставленные строки не сохранились. Доступный план показан выше.'
      : 'Строки не сопоставлены: прогон остановился с ошибкой до разбора.'
  }
  if (status === 'queued' || status === 'running') {
    return 'Строки появятся, когда разбор дойдёт до сопоставления.'
  }
  return 'Сопоставленных строк нет.'
}

export const filterErrors = (errors: ImportValidationError[], severity: string) =>
  severity ? errors.filter((item) => item.severity === severity) : errors

export const groupErrorsByCode = (errors: ImportValidationError[]) => {
  const groups = new Map<string, ImportValidationError[]>()
  for (const item of errors) {
    const bucket = groups.get(item.code) ?? []
    bucket.push(item)
    groups.set(item.code, bucket)
  }
  return [...groups.entries()].map(([code, items]) => ({ code, items }))
}

export interface PlanNode extends PublishPlanItem {
  children: PlanNode[]
}

export const buildPlanTree = (items: PublishPlanItem[]): PlanNode[] => {
  const nodes = new Map<string, PlanNode>()
  for (const item of items) nodes.set(item.id, { ...item, children: [] })
  const roots: PlanNode[] = []
  for (const node of nodes.values()) {
    const parent = node.parent_item_id ? nodes.get(node.parent_item_id) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  const sort = (list: PlanNode[]) => {
    list.sort((left, right) => left.sort_order - right.sort_order)
    list.forEach((node) => sort(node.children))
  }
  sort(roots)
  return roots
}

export const flattenPlan = (nodes: PlanNode[], depth = 0): PlanNode[] =>
  nodes.flatMap((node) => [{ ...node, depth }, ...flattenPlan(node.children, depth + 1)])
