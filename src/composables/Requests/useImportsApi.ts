import type {
  ApiUuid,
  ImportJob,
  ImportJobCreate,
  ImportRow,
  DuplicateReport,
  ImportSchedule,
  ImportScheduleCreate,
  PublishWindow,
  ImportValidationError,
  ImportJobProgress,
  PublishDiff,
  PublishPlanItem,
  PublishStrategy,
} from '@/types'

import { useApi } from './useApi'

/** Import jobs API from sowline_back `JI-35-dry-run-and-publish`. */
export function useImportsApi() {
  const api = useApi('/api/workspaces')
  const jobs = (workspaceId: ApiUuid, jobId?: ApiUuid) =>
    jobId ? `/${workspaceId}/import-jobs/${jobId}` : `/${workspaceId}/import-jobs`

  return {
    listSchedules: (workspaceId: ApiUuid) =>
      api.get<ImportSchedule[]>(`/${workspaceId}/import-schedules/`),

    createSchedule: (workspaceId: ApiUuid, body: ImportScheduleCreate) =>
      api.post<ImportSchedule>(`/${workspaceId}/import-schedules/`, body),

    listJobs: (workspaceId: ApiUuid, templateId?: ApiUuid) =>
      api.get<ImportJob[]>(`${jobs(workspaceId)}/`, {
        params: templateId ? { template_id: templateId } : undefined,
      }),

    createDryRun: (workspaceId: ApiUuid, body: ImportJobCreate) =>
      api.post<ImportJob>(`${jobs(workspaceId)}/`, body),

    getJob: (workspaceId: ApiUuid, jobId: ApiUuid) => api.get<ImportJob>(`${jobs(workspaceId, jobId)}/`),

    getProgress: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<ImportJobProgress>(`${jobs(workspaceId, jobId)}/progress/`),

    cancelJob: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.post<ImportJob>(`${jobs(workspaceId, jobId)}/cancel/`),

    listRows: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<ImportRow[]>(`${jobs(workspaceId, jobId)}/rows/`),

    listPlan: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<PublishPlanItem[]>(`${jobs(workspaceId, jobId)}/plan/`),

    listErrors: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<ImportValidationError[]>(`${jobs(workspaceId, jobId)}/errors/`),

    getDiff: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<PublishDiff>(`${jobs(workspaceId, jobId)}/diff/`),

    publishJob: (
      workspaceId: ApiUuid,
      jobId: ApiUuid,
      body: { strategy: PublishStrategy; sandbox_project_key?: string; block_duplicates?: boolean },
    ) => api.post<ImportJob>(`${jobs(workspaceId, jobId)}/publish/`, body),

    getDuplicates: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<DuplicateReport>(`${jobs(workspaceId, jobId)}/duplicates/`),

    listWindows: (workspaceId: ApiUuid) => api.get<PublishWindow[]>(`/${workspaceId}/publish-windows/`),

    createWindow: (workspaceId: ApiUuid, body: Omit<PublishWindow, 'id'>) =>
      api.post<PublishWindow>(`/${workspaceId}/publish-windows/`, body),

    rerunJob: (
      workspaceId: ApiUuid,
      jobId: ApiUuid,
      body: { failed_only?: boolean; plan_item_ids?: string[] },
    ) => api.post<ImportJob>(`${jobs(workspaceId, jobId)}/rerun/`, body),
  }
}
