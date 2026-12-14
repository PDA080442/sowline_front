import type {
  ApiUuid,
  ImportJob,
  ImportJobCreate,
  ImportRow,
  ImportValidationError,
  PublishPlanItem,
} from '@/types'

import { useApi } from './useApi'

/** Import jobs API from sowline_back `JI-35-dry-run-and-publish`. */
export function useImportsApi() {
  const api = useApi('/api/workspaces')
  const jobs = (workspaceId: ApiUuid, jobId?: ApiUuid) =>
    jobId ? `/${workspaceId}/import-jobs/${jobId}` : `/${workspaceId}/import-jobs`

  return {
    listJobs: (workspaceId: ApiUuid, templateId?: ApiUuid) =>
      api.get<ImportJob[]>(`${jobs(workspaceId)}/`, {
        params: templateId ? { template_id: templateId } : undefined,
      }),

    createDryRun: (workspaceId: ApiUuid, body: ImportJobCreate) =>
      api.post<ImportJob>(`${jobs(workspaceId)}/`, body),

    getJob: (workspaceId: ApiUuid, jobId: ApiUuid) => api.get<ImportJob>(`${jobs(workspaceId, jobId)}/`),

    listRows: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<ImportRow[]>(`${jobs(workspaceId, jobId)}/rows/`),

    listPlan: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<PublishPlanItem[]>(`${jobs(workspaceId, jobId)}/plan/`),

    listErrors: (workspaceId: ApiUuid, jobId: ApiUuid) =>
      api.get<ImportValidationError[]>(`${jobs(workspaceId, jobId)}/errors/`),
  }
}
