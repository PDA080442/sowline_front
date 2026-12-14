import type { ApiUuid, IsoDateTimeString } from './common'

export interface ImportHistoryItem {
  id: ApiUuid
  kind: string
  status: string
  stage: string
  trigger: string
  strategy: string
  template_id: ApiUuid
  template_name: string
  template_version_id: ApiUuid
  version_number: number
  snapshot_id: ApiUuid
  triggered_by_id: ApiUuid | null
  created_at: IsoDateTimeString
  started_at: IsoDateTimeString | null
  finished_at: IsoDateTimeString | null
  summary: Record<string, unknown>
  issue_keys: string[]
  source_job_id: ApiUuid | null
}

export interface AuditLogEntry {
  id: ApiUuid
  action: string
  entity_type: string
  entity_id: string
  actor_id: ApiUuid | null
  trace_id: string
  payload: Record<string, unknown>
  created_at: IsoDateTimeString
}

export interface DiscussionComment {
  id: ApiUuid
  target_type: 'template' | 'import_job' | string
  target_id: ApiUuid
  author_id: ApiUuid | null
  body: string
  created_at: IsoDateTimeString
}

export interface EditLock {
  id: ApiUuid
  target_type: 'template' | 'import_job' | string
  target_id: ApiUuid
  locked_by_id: ApiUuid
  expires_at: IsoDateTimeString
}

export interface PublishWindow {
  id: ApiUuid
  connection_id: ApiUuid | null
  timezone: string
  days_of_week: number[]
  start_minute: number
  end_minute: number
  requests_per_window: number
  window_seconds: number
  enabled: boolean
}

export interface DuplicateMatch {
  key: string
  summary?: string
}

export interface DuplicateReportItem {
  plan_item_id: ApiUuid
  local_key: string
  summary: string
  matches: DuplicateMatch[]
}

export interface DuplicateReport {
  job_id: ApiUuid
  duplicate_count: number
  items: DuplicateReportItem[]
}

export interface AppNotification {
  id: ApiUuid
  workspace_id: ApiUuid | null
  kind: string
  title: string
  body: string
  payload: Record<string, unknown>
  read_at: IsoDateTimeString | null
  created_at: IsoDateTimeString
}

export interface NotificationKindPreference {
  email: boolean
  in_app: boolean
}

export interface NotificationPreferences {
  email_enabled: boolean
  in_app_enabled: boolean
  kinds: Record<string, NotificationKindPreference>
}
