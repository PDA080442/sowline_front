import type { ApiUuid, IsoDateTimeString } from './common'

export type ImportJobKind = 'dry_run' | 'publish'
export type ImportJobStatus = 'queued' | 'running' | 'succeeded' | 'partial' | 'failed' | 'cancelled'
export type ImportJobStage = 'queued' | 'load' | 'map' | 'validate' | 'plan' | 'publish' | 'done'
export type PublishStrategy = 'create' | 'update' | 'skip' | 'upsert' | 'ignore_conflicts'
export type PlanItemAction = 'create' | 'update' | 'skip'
export type PlanItemStatus = 'planned' | 'created' | 'updated' | 'skipped' | 'failed'
export type ScheduleTrigger = 'interval' | 'source_update'

export interface ImportJob {
  id: ApiUuid
  workspace_id: ApiUuid
  template_id: ApiUuid
  template_version_id: ApiUuid
  snapshot_id: ApiUuid
  kind: ImportJobKind | string
  strategy: PublishStrategy | string
  sandbox_project_key: string
  status: ImportJobStatus | string
  stage: ImportJobStage | string
  trigger: string
  progress_current: number
  progress_total: number
  summary: Record<string, unknown>
  error_message: string
  triggered_by_id: ApiUuid | null
  started_at: IsoDateTimeString | null
  finished_at: IsoDateTimeString | null
  created_at: IsoDateTimeString
  source_job_id: ApiUuid | null
}

export interface ImportJobCreate {
  template_id: ApiUuid
  version_id?: ApiUuid | null
  snapshot_id?: ApiUuid | null
  kind: 'dry_run'
}

export interface ImportRow {
  id: ApiUuid
  sheet_name: string
  row_index: number
  source_row: Record<string, unknown>
  rule_id: ApiUuid | null
  issue_type_id: string
  issue_type_name: string
  local_key: string
  parent_key: string
  fields: Record<string, unknown>
  matched: boolean
}

export interface ImportValidationError {
  id: ApiUuid
  row_id: ApiUuid | null
  row_index: number | null
  severity: string
  code: string
  field: string
  message: string
}

export interface PublishPlanItem {
  id: ApiUuid
  row_id: ApiUuid
  parent_item_id: ApiUuid | null
  action: PlanItemAction | string
  status: PlanItemStatus | string
  sort_order: number
  depth: number
  local_key: string
  parent_key: string
  issue_type_id: string
  issue_type_name: string
  fields: Record<string, unknown>
  sheet_name: string
  row_index: number
  jira_issue_key: string
  jira_issue_id: string
  idempotency_key: string
  attempt_count: number
  last_error: string
  link_status: string
  link_error: string
}

export interface ImportJobProgress {
  id: ApiUuid
  status: ImportJobStatus | string
  stage: ImportJobStage | string
  progress_current: number
  progress_total: number
  percent: number
  cancellable: boolean
  errors: ImportValidationError[]
}

export interface PublishDiffItem {
  plan_item_id: ApiUuid
  local_key: string
  action: string
  jira_issue_key: string
  link_requests: number
}

export interface PublishDiff {
  job_id: ApiUuid
  snapshot_id: ApiUuid
  creates: number
  updates: number
  skips: number
  link_requests: number
  estimated_requests: number
  estimated_seconds: number
  items: PublishDiffItem[]
}

export interface ImportSchedule {
  id: ApiUuid
  template_id: ApiUuid
  trigger: ScheduleTrigger | string
  interval_minutes: number
  run_publish: boolean
  strategy: string
  enabled: boolean
  next_run_at: IsoDateTimeString | null
}

export interface ImportScheduleCreate {
  template_id: ApiUuid
  trigger: ScheduleTrigger
  interval_minutes?: number
  run_publish?: boolean
}
