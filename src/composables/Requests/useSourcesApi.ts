import type {
  ApiUuid,
  CsvDelimiterChoice,
  GoogleSheetSource,
  GoogleSheetSourceListItem,
  PresetBinding,
  PresetSourceType,
  SourceAcceptedResponse,
  SourceFile,
  SourceFileListItem,
  SourcePreset,
  SourcePresetCreate,
  SourcePresetListItem,
  SourceRefreshRun,
  SourceSnapshotListItem,
  SnapshotCompareResult,
} from '@/types'

import { apiClient, parseApiError } from '@/api/client'

import { useApi } from './useApi'

export interface SourceFileUploadPayload {
  file: File
  name?: string
  delimiter?: CsvDelimiterChoice | ''
  encoding?: string
  presetId?: string
}

export interface SourceFileReparsePayload {
  delimiter?: CsvDelimiterChoice | ''
  encoding?: string
}

export interface GoogleSheetSourceCreatePayload {
  spreadsheet_url: string
  name?: string
  worksheet_title?: string
  preset_id?: string
}

/**
 * Workspace source API.
 * Contract: sowline_back branch `JI-23-sources-data` (`sources/urls.py`).
 */
export function useSourcesApi() {
  const api = useApi('/api/workspaces')

  const filesBase = (workspaceId: ApiUuid, sourceId?: ApiUuid) =>
    sourceId ? `/${workspaceId}/source-files/${sourceId}` : `/${workspaceId}/source-files`

  const googleBase = (workspaceId: ApiUuid, sourceId?: ApiUuid) =>
    sourceId
      ? `/${workspaceId}/google-sheet-sources/${sourceId}`
      : `/${workspaceId}/google-sheet-sources`

  const presetsBase = (workspaceId: ApiUuid, presetId?: ApiUuid) =>
    presetId ? `/${workspaceId}/source-presets/${presetId}` : `/${workspaceId}/source-presets`

  const uploadFile = async (
    workspaceId: ApiUuid,
    payload: SourceFileUploadPayload,
  ): Promise<SourceFile> => {
    const form = new FormData()
    form.append('file', payload.file)

    if (payload.name?.trim()) {
      form.append('name', payload.name.trim())
    }

    if (payload.delimiter) {
      form.append('delimiter', payload.delimiter)
    }

    if (payload.encoding) {
      form.append('encoding', payload.encoding)
    }

    if (payload.presetId) {
      form.append('preset_id', payload.presetId)
    }

    try {
      const response = await apiClient.post<SourceFile>(
        `/api/workspaces${filesBase(workspaceId)}/`,
        form,
      )
      return response.data
    } catch (error) {
      throw parseApiError(error)
    }
  }

  return {
    /** `GET /api/workspaces/{workspace_id}/source-files/` */
    listFiles: (workspaceId: ApiUuid) =>
      api.get<SourceFileListItem[]>(`${filesBase(workspaceId)}/`),

    /** `POST /api/workspaces/{workspace_id}/source-files/` multipart. */
    uploadFile,

    /** `GET /api/workspaces/{workspace_id}/source-files/{id}/` */
    getFile: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.get<SourceFile>(`${filesBase(workspaceId, sourceId)}/`),

    /** `POST .../source-files/{id}/deactivate/` */
    deactivateFile: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.post<SourceFile>(`${filesBase(workspaceId, sourceId)}/deactivate/`),

    /** `POST .../source-files/{id}/reparse/` — HTTP 202. */
    reparseFile: (workspaceId: ApiUuid, sourceId: ApiUuid, body: SourceFileReparsePayload = {}) =>
      api.post<SourceAcceptedResponse>(`${filesBase(workspaceId, sourceId)}/reparse/`, body),

    /** `POST .../source-files/{id}/apply-preset/` */
    applyFilePreset: (workspaceId: ApiUuid, sourceId: ApiUuid, presetId: ApiUuid) =>
      api.post<PresetBinding>(`${filesBase(workspaceId, sourceId)}/apply-preset/`, {
        preset_id: presetId,
      }),

    /** `GET .../source-files/{id}/refresh-runs/` */
    listFileRefreshRuns: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.get<SourceRefreshRun[]>(`${filesBase(workspaceId, sourceId)}/refresh-runs/`),

    /** `GET .../source-files/{id}/snapshots/` */
    listFileSnapshots: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.get<SourceSnapshotListItem[]>(`${filesBase(workspaceId, sourceId)}/snapshots/`),

    /** `GET .../source-files/{id}/snapshots/compare/` */
    compareFileSnapshots: (
      workspaceId: ApiUuid,
      sourceId: ApiUuid,
      params?: { current?: ApiUuid; previous?: ApiUuid },
    ) =>
      api.get<SnapshotCompareResult>(`${filesBase(workspaceId, sourceId)}/snapshots/compare/`, {
        params,
      }),

    /** `GET /api/workspaces/{workspace_id}/google-sheet-sources/` */
    listGoogleSheets: (workspaceId: ApiUuid) =>
      api.get<GoogleSheetSourceListItem[]>(`${googleBase(workspaceId)}/`),

    /** `POST /api/workspaces/{workspace_id}/google-sheet-sources/` */
    createGoogleSheet: (workspaceId: ApiUuid, body: GoogleSheetSourceCreatePayload) =>
      api.post<GoogleSheetSource>(`${googleBase(workspaceId)}/`, body),

    /** `GET .../google-sheet-sources/{id}/` */
    getGoogleSheet: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.get<GoogleSheetSource>(`${googleBase(workspaceId, sourceId)}/`),

    /** `POST .../google-sheet-sources/{id}/deactivate/` */
    deactivateGoogleSheet: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.post<GoogleSheetSource>(`${googleBase(workspaceId, sourceId)}/deactivate/`),

    /** `POST .../google-sheet-sources/{id}/refresh/` — HTTP 202. */
    refreshGoogleSheet: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.post<SourceAcceptedResponse>(`${googleBase(workspaceId, sourceId)}/refresh/`),

    /** `POST .../google-sheet-sources/{id}/apply-preset/` */
    applyGooglePreset: (workspaceId: ApiUuid, sourceId: ApiUuid, presetId: ApiUuid) =>
      api.post<PresetBinding>(`${googleBase(workspaceId, sourceId)}/apply-preset/`, {
        preset_id: presetId,
      }),

    listGoogleRefreshRuns: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.get<SourceRefreshRun[]>(`${googleBase(workspaceId, sourceId)}/refresh-runs/`),

    listGoogleSnapshots: (workspaceId: ApiUuid, sourceId: ApiUuid) =>
      api.get<SourceSnapshotListItem[]>(`${googleBase(workspaceId, sourceId)}/snapshots/`),

    compareGoogleSnapshots: (
      workspaceId: ApiUuid,
      sourceId: ApiUuid,
      params?: { current?: ApiUuid; previous?: ApiUuid },
    ) =>
      api.get<SnapshotCompareResult>(`${googleBase(workspaceId, sourceId)}/snapshots/compare/`, {
        params,
      }),

    /** `GET /api/workspaces/{workspace_id}/source-presets/?source_type=` */
    listPresets: (workspaceId: ApiUuid, sourceType?: PresetSourceType) =>
      api.get<SourcePresetListItem[]>(`${presetsBase(workspaceId)}/`, {
        params: sourceType ? { source_type: sourceType } : undefined,
      }),

    /** `POST /api/workspaces/{workspace_id}/source-presets/` */
    createPreset: (workspaceId: ApiUuid, body: SourcePresetCreate) =>
      api.post<SourcePreset>(`${presetsBase(workspaceId)}/`, body),

    /** `POST .../source-presets/{id}/deactivate/` */
    deactivatePreset: (workspaceId: ApiUuid, presetId: ApiUuid) =>
      api.post<SourcePreset>(`${presetsBase(workspaceId, presetId)}/deactivate/`),
  }
}
