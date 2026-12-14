import type { ApiUuid, IsoDateTimeString } from './common'

export type TemplateSourceType = 'file' | 'google' | ''

export type TemplateVersionStatus = 'draft' | 'in_review' | 'published' | 'archived'

export type ReviewDecision = 'approved' | 'rejected' | ''

export type LibraryStatus = 'private' | 'shared'

export type CompatibilityStatus = 'unknown' | 'compatible' | 'incompatible'

export type MappingSourceKind =
  | 'column'
  | 'constant'
  | 'concat'
  | 'lookup'
  | 'fallback'
  | 'default'
  | 'enum_mapping'
  | 'pipeline'

export interface TemplateVersionSummary {
  id: ApiUuid
  version_number: number
  status: TemplateVersionStatus | string
  note: string
  based_on_version_number: number | null
  created_by_id: ApiUuid | null
  published_by_id: ApiUuid | null
  published_at: IsoDateTimeString | null
  submitted_at: IsoDateTimeString | null
  reviewed_at: IsoDateTimeString | null
  reviewed_by_id: ApiUuid | null
  review_decision: ReviewDecision | string
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface TemplateFieldMapping {
  id: ApiUuid
  position: number
  jira_field_key: string
  jira_field_name: string
  source_kind: MappingSourceKind | string
  config: Record<string, unknown>
}

export interface TemplateRule {
  id: ApiUuid
  name: string
  position: number
  issue_type_id: string
  issue_type_name: string
  parent_rule_id: ApiUuid | null
  key_column: string
  parent_column: string
  row_filter: Record<string, unknown>
  mappings: TemplateFieldMapping[]
}

export interface TemplateVersion extends TemplateVersionSummary {
  template_id: ApiUuid
  rules: TemplateRule[]
}

export interface ImportTemplate {
  id: ApiUuid
  workspace_id: ApiUuid
  name: string
  description: string
  jira_connection_id: ApiUuid
  jira_project_key: string
  source_type: TemplateSourceType | string
  source_id: ApiUuid | null
  is_active: boolean
  published_version_id: ApiUuid | null
  library_status: LibraryStatus | string
  is_featured: boolean
  is_recommended: boolean
  forked_from_id: ApiUuid | null
  forked_from_version_id: ApiUuid | null
  last_validated_at: IsoDateTimeString | null
  compatibility_status: CompatibilityStatus | string
  latest_version: TemplateVersionSummary | null
  created_by_id: ApiUuid | null
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface ImportTemplateCreate {
  name: string
  description?: string
  jira_connection_id: string
  source_type?: TemplateSourceType
  source_id?: string | null
  note?: string
}

export interface ImportTemplateUpdate {
  name?: string
  description?: string
  jira_connection_id?: string
  source_type?: TemplateSourceType
  source_id?: string | null
}

export interface MappingWrite {
  jira_field_key: string
  jira_field_name?: string
  source_kind: MappingSourceKind
  config: Record<string, unknown>
  position?: number
}

export interface RuleWrite {
  client_key: string
  name: string
  position?: number
  issue_type_id: string
  issue_type_name?: string
  parent_client_key?: string | null
  key_column?: string
  parent_column?: string
  row_filter?: Record<string, unknown>
  mappings?: MappingWrite[]
}

export interface ValidationIssue {
  severity: string
  code: string
  message: string
  rule_id?: string | null
  field?: string | null
}

export interface TemplateValidation {
  valid: boolean
  dry_run_allowed: boolean
  error_count: number
  warning_count: number
  issues: ValidationIssue[]
}

export interface FieldHint {
  key: string
  name: string
  jira_id: string
  is_custom: boolean
  template_field_type: string
  is_required: boolean
}

export interface IssueTypeFieldHints {
  jira_id: string
  name: string
  hierarchy_level: number | null
  is_subtask: boolean
  required_fields: FieldHint[]
  optional_fields: FieldHint[]
  notes: string[]
}

export interface ConnectionFieldHints {
  connection_id: ApiUuid
  project_key: string
  metadata_status: string
  issue_types: IssueTypeFieldHints[]
}

export interface TransformCatalogItem {
  op: string
  params: string[]
  description: string
}

export interface ReviewComment {
  id: ApiUuid
  author_id: ApiUuid | null
  body: string
  created_at: IsoDateTimeString
}

export interface PreviewStep {
  op: string
  before: string
  after: string
}

export interface PreviewField {
  jira_field_key: string
  jira_field_name: string
  value: string
  steps: PreviewStep[]
}

export interface PreviewRuleError {
  code: string
  field: string
  message: string
}

export interface PreviewRule {
  rule_id: ApiUuid
  rule_name: string
  issue_type_id: string
  issue_type_name: string
  parent_key: string
  fields: PreviewField[]
  errors: PreviewRuleError[]
}

export interface CoverageRequiredField {
  key: string
  mapped: boolean
  empty_count: number
  filled_count: number
}

export interface CoverageIssueType {
  rule_id: ApiUuid
  name: string
  issue_type_id: string
  matched_rows: number
  required_fields: CoverageRequiredField[]
}

export interface CoverageRisk {
  code: string
  message: string
  rule_id: ApiUuid | null
  field?: string | null
}

export interface CoverageUnusedMapping {
  rule_id: ApiUuid
  jira_field_key: string
}

export interface MigrationIssue {
  code: string
  message: string
  severity: string
  field?: string | null
  issue_type_id?: string | null
}

export interface MigrationReport {
  template_id: ApiUuid
  published_version_id: ApiUuid | null
  publish_blocked: boolean
  compatibility_status: string
  issues: MigrationIssue[]
}

export interface FieldCoverage {
  version_id: ApiUuid
  mode: string
  row_count: number
  issue_types: CoverageIssueType[]
  high_risk: CoverageRisk[]
  unused_mappings: CoverageUnusedMapping[]
}

export interface PreviewRowResult {
  version_id: ApiUuid
  matched: boolean
  rules: PreviewRule[]
}

export interface VersionCompare {
  left_version_id: ApiUuid
  right_version_id: ApiUuid
  left_version_number: number
  right_version_number: number
  added_rules: string[]
  removed_rules: string[]
  changed_rules: Array<{ name?: string; fields?: string[] }>
}
