export interface SlaBucket {
  count: number
  succeeded: number
  failed: number
  partial: number
  success_rate: number
  avg_duration_seconds: number | null
}

export interface SlaTopError {
  message: string
  count: number
}

export interface SlaProblemTemplate {
  template_id: string
  template_name: string
  failed: number
}

export interface SlaReport {
  window_days: number
  dry_run: SlaBucket
  publish: SlaBucket
  top_errors: SlaTopError[]
  problem_templates: SlaProblemTemplate[]
}

export interface QueueSnapshot {
  name: string
  depth: number | null
  active: number | null
  reserved: number | null
  workers: number | null
  detail: string
}

export interface QueueJob {
  job_id: string
  kind: string
  status: string
  stage: string
  error_message: string
  started_at: string | null
  finished_at: string | null
  created_at: string
}

export interface QueueReport {
  queues: QueueSnapshot[]
  stuck_jobs: QueueJob[]
  failed_jobs: QueueJob[]
}
