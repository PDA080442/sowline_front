import type {
  ApiUuid,
  ConnectionFieldHints,
  FieldCoverage,
  ImportTemplate,
  ImportTemplateCreate,
  ImportTemplateUpdate,
  MigrationReport,
  ReviewComment,
  RuleWrite,
  PreviewRowResult,
  TemplateValidation,
  TemplateVersion,
  TemplateVersionSummary,
  TransformCatalogItem,
  VersionCompare,
} from '@/types'

import { useApi } from './useApi'

/** Import template API from sowline_back `JI-25-templates-and-mapping`. */
export function useTemplatesApi() {
  const api = useApi('/api/workspaces')

  const templates = (workspaceId: ApiUuid, templateId?: ApiUuid) =>
    templateId
      ? `/${workspaceId}/import-templates/${templateId}`
      : `/${workspaceId}/import-templates`

  const version = (workspaceId: ApiUuid, templateId: ApiUuid, versionId?: ApiUuid) =>
    versionId
      ? `${templates(workspaceId, templateId)}/versions/${versionId}`
      : `${templates(workspaceId, templateId)}/versions`

  return {
    listTemplates: (workspaceId: ApiUuid) =>
      api.get<ImportTemplate[]>(`${templates(workspaceId)}/`),

    createTemplate: (workspaceId: ApiUuid, body: ImportTemplateCreate) =>
      api.post<ImportTemplate>(`${templates(workspaceId)}/`, body),

    getTemplate: (workspaceId: ApiUuid, templateId: ApiUuid) =>
      api.get<ImportTemplate>(`${templates(workspaceId, templateId)}/`),

    updateTemplate: (workspaceId: ApiUuid, templateId: ApiUuid, body: ImportTemplateUpdate) =>
      api.patch<ImportTemplate>(`${templates(workspaceId, templateId)}/`, body),

    deactivateTemplate: (workspaceId: ApiUuid, templateId: ApiUuid) =>
      api.post<ImportTemplate>(`${templates(workspaceId, templateId)}/deactivate/`),

    migrationReport: (workspaceId: ApiUuid, templateId: ApiUuid) =>
      api.post<MigrationReport>(`${templates(workspaceId, templateId)}/migration-report/`),

    listVersions: (workspaceId: ApiUuid, templateId: ApiUuid) =>
      api.get<TemplateVersionSummary[]>(`${version(workspaceId, templateId)}/`),

    createVersion: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      body: { note?: string; source_version_id?: string },
    ) => api.post<TemplateVersion>(`${version(workspaceId, templateId)}/`, body),

    getVersion: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid) =>
      api.get<TemplateVersion>(`${version(workspaceId, templateId, versionId)}/`),

    updateVersionNote: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid, note: string) =>
      api.patch<TemplateVersion>(`${version(workspaceId, templateId, versionId)}/`, { note }),

    listLibrary: (workspaceId: ApiUuid, params?: { q?: string; project_key?: string }) =>
      api.get<ImportTemplate[]>(`/${workspaceId}/template-library/`, { params }),

    shareTemplate: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      body: { featured?: boolean; recommended?: boolean } = {},
    ) => api.post<ImportTemplate>(`${templates(workspaceId, templateId)}/share/`, body),

    unshareTemplate: (workspaceId: ApiUuid, templateId: ApiUuid) =>
      api.post<ImportTemplate>(`${templates(workspaceId, templateId)}/unshare/`),

    forkTemplate: (workspaceId: ApiUuid, templateId: ApiUuid, name: string) =>
      api.post<ImportTemplate>(`${templates(workspaceId, templateId)}/fork/`, { name }),

    copyTemplate: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      body: { name: string; description?: string; jira_connection_id?: string },
    ) => api.post<ImportTemplate>(`${templates(workspaceId, templateId)}/copy/`, body),

    reviewVersion: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      versionId: ApiUuid,
      body: { decision: 'approved' | 'rejected'; comment?: string },
    ) => api.post<TemplateVersion>(`${version(workspaceId, templateId, versionId)}/review/`, body),

    archiveVersion: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid) =>
      api.post<TemplateVersion>(`${version(workspaceId, templateId, versionId)}/archive/`),

    listComments: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid) =>
      api.get<ReviewComment[]>(`${version(workspaceId, templateId, versionId)}/comments/`),

    addComment: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid, body: string) =>
      api.post<ReviewComment>(`${version(workspaceId, templateId, versionId)}/comments/`, { body }),

    compareVersions: (workspaceId: ApiUuid, templateId: ApiUuid, left: ApiUuid, right: ApiUuid) =>
      api.get<VersionCompare>(`${templates(workspaceId, templateId)}/versions/compare/`, {
        params: { left, right },
      }),

    replaceRules: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      versionId: ApiUuid,
      rules: RuleWrite[],
    ) =>
      api.put<TemplateVersion>(`${version(workspaceId, templateId, versionId)}/rules/`, { rules }),

    validateVersion: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid) =>
      api.post<TemplateValidation>(`${version(workspaceId, templateId, versionId)}/validate/`),

    coverage: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid) =>
      api.get<FieldCoverage>(`${version(workspaceId, templateId, versionId)}/coverage/`),

    previewRow: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      versionId: ApiUuid,
      body: { row: Record<string, string>; rule_id?: string },
    ) => api.post<PreviewRowResult>(`${version(workspaceId, templateId, versionId)}/preview-row/`, body),

    publishVersion: (
      workspaceId: ApiUuid,
      templateId: ApiUuid,
      versionId: ApiUuid,
      body?: { confirm_migration?: boolean },
    ) =>
      api.post<TemplateVersion>(
        `${version(workspaceId, templateId, versionId)}/publish/`,
        body ?? {},
      ),

    submitReview: (workspaceId: ApiUuid, templateId: ApiUuid, versionId: ApiUuid) =>
      api.post<TemplateVersion>(`${version(workspaceId, templateId, versionId)}/submit-review/`),

    fieldHints: (workspaceId: ApiUuid, connectionId: ApiUuid) =>
      api.get<ConnectionFieldHints>(
        `/${workspaceId}/jira-connections/${connectionId}/field-hints/`,
      ),

    transformCatalog: (workspaceId: ApiUuid) =>
      api.get<TransformCatalogItem[]>(`/${workspaceId}/transform-catalog/`),
  }
}
