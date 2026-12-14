import type { ApiUuid, IsoDateTimeString } from './common'

/** `SourceParseStatus` on file and Google Sheet sources. */
export type SourceParseStatus = 'pending' | 'parsing' | 'ready' | 'failed'

export type SourceFileType = 'xlsx' | 'csv'

/** Preset source type. File routes use `files`; the API value is `file`. */
export type PresetSourceType = 'file' | 'google'

export type PresetBindingStatus = 'applied' | 'failed' | 'stale'

export type RefreshRunStatus = 'succeeded' | 'failed' | 'truncated'

export type RefreshTrigger = 'parse' | 'reparse' | 'google_refresh' | 'preset_apply' | 'manual'

/** CSV delimiter choice accepted by upload, reparse, and presets. */
export type CsvDelimiterChoice = 'comma' | 'semicolon' | 'tab' | 'pipe'

export interface SourceColumn {
  index: number
  name: string
}

export interface SourceParseWarning {
  code: string
  message: string
}

export interface AppliedPresetSummary {
  id: ApiUuid
  name: string
  source_type: PresetSourceType
  version: number
}

export interface ActiveSnapshotSummary {
  id: ApiUuid
  row_count: number
  sheet_count: number
  checksum: string
  is_active: boolean
  is_truncated: boolean
  created_at: IsoDateTimeString
}

export interface SourceSheet {
  id: ApiUuid
  index: number
  name: string
  row_count: number
  column_count: number
  columns: SourceColumn[]
  preview_rows: Array<Array<string | number | boolean | null>>
}

export interface SourceFileListItem {
  id: ApiUuid
  name: string
  file_type: SourceFileType | string
  size_bytes: number
  content_type: string
  status: SourceParseStatus | string
  sheet_count: number
  encoding: string
  delimiter: string
  encoding_override: string
  delimiter_override: string
  encoding_confidence: number | null
  warnings: SourceParseWarning[]
  applied_preset: AppliedPresetSummary | null
  applied_settings: Record<string, unknown>
  active_snapshot: ActiveSnapshotSummary | null
  error_message: string
  parse_started_at: IsoDateTimeString | null
  parsed_at: IsoDateTimeString | null
  is_active: boolean
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface SourceFile extends SourceFileListItem {
  checksum: string
  sheets: SourceSheet[]
}

export interface GoogleSheetTab {
  id: ApiUuid
  index: number
  name: string
  row_count: number
  column_count: number
  columns: SourceColumn[]
  preview_rows: Array<Array<string | number | boolean | null>>
}

export interface GoogleSheetSourceListItem {
  id: ApiUuid
  name: string
  spreadsheet_id: string
  spreadsheet_url: string
  worksheet_title: string
  status: SourceParseStatus | string
  sheet_count: number
  applied_preset: AppliedPresetSummary | null
  applied_settings: Record<string, unknown>
  active_snapshot: ActiveSnapshotSummary | null
  error_message: string
  last_sync_started_at: IsoDateTimeString | null
  synced_at: IsoDateTimeString | null
  is_active: boolean
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface GoogleSheetSource extends GoogleSheetSourceListItem {
  tabs: GoogleSheetTab[]
}

export interface SourceAcceptedResponse {
  status: string
  detail: string
}

export interface PresetSettings {
  sheet?: string | number | null
  header_row?: number | null
  delimiter?: CsvDelimiterChoice | '' | null
  encoding?: string | null
  selected_columns?: string[]
  ignore_rows?: number[]
  preview_rows?: number | null
}

export interface SourcePresetListItem {
  id: ApiUuid
  name: string
  description: string
  source_type: PresetSourceType
  version: number
  last_applied_at: IsoDateTimeString | null
  is_active: boolean
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface SourcePreset extends SourcePresetListItem {
  settings: PresetSettings
}

export interface SourcePresetCreate {
  name: string
  description?: string
  source_type: PresetSourceType
  settings?: PresetSettings
}

export interface PresetBinding {
  id: ApiUuid
  preset: SourcePresetListItem
  source_type: PresetSourceType
  source_id: ApiUuid
  applied_version: number
  status: PresetBindingStatus | string
  applied_settings: PresetSettings
  last_applied_at: IsoDateTimeString | null
  last_error: string
  is_stale: boolean
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface SourceRefreshRun {
  id: ApiUuid
  source_type: PresetSourceType
  source_id: ApiUuid
  snapshot: ApiUuid | null
  trigger: RefreshTrigger | string
  status: RefreshRunStatus | string
  from_where: string
  error_message: string
  started_at: IsoDateTimeString
  finished_at: IsoDateTimeString | null
  meta: Record<string, unknown>
  created_at: IsoDateTimeString
}

export interface SourceSnapshotListItem {
  id: ApiUuid
  source_type: PresetSourceType
  source_id: ApiUuid
  row_count: number
  sheet_count: number
  checksum: string
  is_active: boolean
  is_truncated: boolean
  created_at: IsoDateTimeString
  updated_at: IsoDateTimeString
}

export interface SnapshotCompareSummary {
  row_count_delta: number
  sheet_count_delta: number
  sheets_added: string[]
  sheets_removed: string[]
  columns_added: string[]
  columns_removed: string[]
  changed_cells_estimate: number
  current_truncated: boolean
  previous_truncated: boolean
}

export interface SnapshotCompareResult {
  current_id: ApiUuid
  previous_id: ApiUuid
  summary: SnapshotCompareSummary
}
