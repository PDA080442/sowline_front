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
