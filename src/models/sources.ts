import type {
  CsvDelimiterChoice,
  GoogleSheetSourceListItem,
  PresetSourceType,
  SourceFileListItem,
  SourceParseWarning,
} from '@/types'

/** Backend default `SOURCE_FILE_MAX_SIZE_BYTES`. */
export const MAX_SOURCE_FILE_BYTES = 10 * 1024 * 1024

export const SOURCE_POLL_INTERVAL_MS = 4000

export const CSV_DELIMITER_OPTIONS: Array<{ value: CsvDelimiterChoice; title: string }> = [
  { value: 'comma', title: 'Запятая (,)' },
  { value: 'semicolon', title: 'Точка с запятой (;)' },
  { value: 'tab', title: 'Табуляция' },
  { value: 'pipe', title: 'Вертикальная черта (|)' },
]

export const SOURCE_ENCODING_OPTIONS: string[] = [
  'utf-8',
  'utf-8-sig',
  'utf-16',
  'cp1251',
  'latin-1',
  'ascii',
]

export type SourceRouteKind = 'files' | 'google'

export interface SourceTableRow {
  id: string
  kind: SourceRouteKind
  name: string
  status: string
  meta: string
  updatedAt: string
  sheetCount: number
  presetName: string | null
  warningCount: number
  errorMessage: string
}

const DELIMITER_LABELS: Record<string, string> = {
  comma: 'Запятая',
  semicolon: 'Точка с запятой',
  tab: 'Табуляция',
  pipe: 'Вертикальная черта',
  ',': 'Запятая',
  ';': 'Точка с запятой',
  '\t': 'Табуляция',
  '|': 'Вертикальная черта',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'В очереди',
  parsing: 'Обработка',
  ready: 'Готов',
  failed: 'Ошибка',
}

const TRIGGER_LABELS: Record<string, string> = {
  parse: 'Первый разбор',
  reparse: 'Повторный разбор',
  google_refresh: 'Обновление Google Sheets',
  preset_apply: 'Применение пресета',
  manual: 'Вручную',
}

const RUN_STATUS_LABELS: Record<string, string> = {
  succeeded: 'Успешно',
  failed: 'Ошибка',
  truncated: 'Обрезано',
}

const WARNING_HINTS: Record<string, string> = {
  BOM_DETECTED: 'В файле найден BOM. Текст читается как UTF-8.',
  ENCODING_LOW_CONFIDENCE:
    'Кодировка определена неуверенно. Проверьте превью и при необходимости укажите кодировку вручную.',
  DECODE_REPLACED: 'Часть символов не удалось прочитать и они были заменены.',
  DELIMITER_GUESS_FAILED: 'Не удалось надёжно определить разделитель CSV.',
  RAGGED_ROWS: 'В строках разное число колонок.',
  ENCODING_OVERRIDE_USED: 'Применена выбранная кодировка.',
  DELIMITER_OVERRIDE_USED: 'Применён выбранный разделитель.',
}

const GOOGLE_SHEETS_URL_RE =
  /(?:https?:\/\/)?(?:docs\.google\.com\/spreadsheets\/d\/|spreadsheets\/d\/)([a-zA-Z0-9-_]+)/

const SPREADSHEET_ID_RE = /^[a-zA-Z0-9-_]{20,}$/

export const isSourceInProgress = (status: string): boolean =>
  status === 'pending' || status === 'parsing'

export const getSourceStatusLabel = (status: string): string => STATUS_LABELS[status] ?? status

export const getSourceStatusColor = (status: string): string => {
  if (status === 'ready') {
    return 'success'
  }

  if (status === 'failed') {
    return 'error'
  }

  if (status === 'parsing' || status === 'pending') {
    return 'warning'
  }

  return 'grey'
}

export const getRefreshTriggerLabel = (trigger: string): string =>
  TRIGGER_LABELS[trigger] ?? trigger

export const getRefreshRunStatusLabel = (status: string): string =>
  RUN_STATUS_LABELS[status] ?? status

export const getDelimiterLabel = (value: string): string => {
  if (!value) {
    return '—'
  }

  return DELIMITER_LABELS[value] ?? value
}

export const getWarningText = (warning: SourceParseWarning): string => {
  if (warning.message) {
    return warning.message
  }

  return WARNING_HINTS[warning.code] ?? warning.code
}

export const normalizeWarnings = (warnings: unknown): SourceParseWarning[] => {
  if (!Array.isArray(warnings)) {
    return []
  }

  return warnings
    .map((item) => {
      if (typeof item === 'string') {
        return { code: '', message: item }
      }

      if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>
        return {
          code: typeof record.code === 'string' ? record.code : '',
          message: typeof record.message === 'string' ? record.message : '',
        }
      }

      return { code: '', message: '' }
    })
    .filter((warning) => warning.message || warning.code)
}

export const formatSourceDateTime = (iso: string | null | undefined): string => {
  if (!iso) {
    return '—'
  }

  const date = new Date(iso)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return date.toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '—'
  }

  if (bytes < 1024) {
    return `${bytes} Б`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} КБ`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`
}

export const routeKindToSourceType = (kind: SourceRouteKind): PresetSourceType =>
  kind === 'files' ? 'file' : 'google'

export const isSourceRouteKind = (value: string): value is SourceRouteKind =>
  value === 'files' || value === 'google'

export const extractSpreadsheetId = (urlOrId: string): string | null => {
  const value = urlOrId.trim()

  if (!value) {
    return null
  }

  const match = GOOGLE_SHEETS_URL_RE.exec(value)

  if (match?.[1]) {
    return match[1]
  }

  if (SPREADSHEET_ID_RE.test(value)) {
    return value
  }

  return null
}

export const fileExtension = (filename: string): string => {
  const index = filename.lastIndexOf('.')
  return index >= 0 ? filename.slice(index).toLowerCase() : ''
}

export interface SourceFileFormValues {
  file: File | null
  name: string
  delimiter: CsvDelimiterChoice | ''
  encoding: string
  presetId: string
}

export interface GoogleSheetFormValues {
  spreadsheetUrl: string
  name: string
  worksheetTitle: string
  presetId: string
}

export interface PresetFormValues {
  name: string
  description: string
  delimiter: CsvDelimiterChoice | ''
  encoding: string
  headerRow: string
}

export const emptySourceFileForm = (): SourceFileFormValues => ({
  file: null,
  name: '',
  delimiter: '',
  encoding: '',
  presetId: '',
})

export const emptyGoogleSheetForm = (): GoogleSheetFormValues => ({
  spreadsheetUrl: '',
  name: '',
  worksheetTitle: '',
  presetId: '',
})

export const emptyPresetForm = (): PresetFormValues => ({
  name: '',
  description: '',
  delimiter: '',
  encoding: '',
  headerRow: '',
})

export const validateSourceFileForm = (values: SourceFileFormValues): Record<string, string> => {
  const errors: Record<string, string> = {}

  if (!values.file) {
    errors.file = 'Выберите файл Excel или CSV'
  } else {
    const extension = fileExtension(values.file.name)

    if (extension !== '.xlsx' && extension !== '.csv') {
      errors.file = 'Допустимы только файлы .xlsx и .csv'
    } else if (values.file.size > MAX_SOURCE_FILE_BYTES) {
      errors.file = `Максимальный размер файла — ${formatFileSize(MAX_SOURCE_FILE_BYTES)}`
    }
  }

  if (values.encoding && !SOURCE_ENCODING_OPTIONS.includes(values.encoding)) {
    errors.encoding = 'Укажите поддерживаемую кодировку'
  }

  return errors
}

export const validateGoogleSheetForm = (values: GoogleSheetFormValues): Record<string, string> => {
  const errors: Record<string, string> = {}

  if (!values.spreadsheetUrl.trim()) {
    errors.spreadsheet_url = 'Укажите ссылку или идентификатор таблицы'
  } else if (!extractSpreadsheetId(values.spreadsheetUrl)) {
    errors.spreadsheet_url = 'Некорректная ссылка Google Sheets или идентификатор таблицы'
  }

  return errors
}

export const validatePresetForm = (
  values: PresetFormValues,
  sourceType: PresetSourceType,
): Record<string, string> => {
  const errors: Record<string, string> = {}
  const name = values.name.trim()

  if (!name) {
    errors.name = 'Укажите название пресета'
  } else if (name.length > 255) {
    errors.name = 'Название не длиннее 255 символов'
  }

  if (values.headerRow.trim()) {
    const headerRow = Number(values.headerRow)

    if (!Number.isInteger(headerRow) || headerRow < 0) {
      errors.header_row = 'Номер строки заголовка — целое число от 0'
    }
  }

  if (sourceType === 'google' && (values.delimiter || values.encoding)) {
    errors.settings = 'Кодировка и разделитель доступны только для файловых пресетов'
  }

  return errors
}

export const toFileTableRow = (item: SourceFileListItem): SourceTableRow => ({
  id: item.id,
  kind: 'files',
  name: item.name,
  status: item.status,
  meta: `${item.file_type.toUpperCase()} · ${formatFileSize(item.size_bytes)}`,
  updatedAt: item.parsed_at || item.updated_at,
  sheetCount: item.sheet_count,
  presetName: item.applied_preset?.name ?? null,
  warningCount: normalizeWarnings(item.warnings).length,
  errorMessage: item.error_message,
})

export const toGoogleTableRow = (item: GoogleSheetSourceListItem): SourceTableRow => ({
  id: item.id,
  kind: 'google',
  name: item.name,
  status: item.status,
  meta: item.worksheet_title || item.spreadsheet_id,
  updatedAt: item.synced_at || item.updated_at,
  sheetCount: item.sheet_count,
  presetName: item.applied_preset?.name ?? null,
  warningCount: 0,
  errorMessage: item.error_message,
})
