import { describe, expect, it } from 'vitest'

import {
  extractSpreadsheetId,
  formatFileSize,
  getDelimiterLabel,
  getWarningText,
  isSourceInProgress,
  normalizeWarnings,
  validateGoogleSheetForm,
  validateSourceFileForm,
} from '@/models/sources'

describe('source helpers', () => {
  it('detects in-progress parse statuses', () => {
    expect(isSourceInProgress('pending')).toBe(true)
    expect(isSourceInProgress('parsing')).toBe(true)
    expect(isSourceInProgress('ready')).toBe(false)
  })

  it('extracts a spreadsheet id from a Google Sheets URL', () => {
    expect(
      extractSpreadsheetId(
        'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit',
      ),
    ).toBe('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms')
    expect(extractSpreadsheetId('not a sheet')).toBeNull()
  })

  it('rejects an empty upload and an oversized or unknown file', () => {
    expect(
      validateSourceFileForm({ file: null, name: '', delimiter: '', encoding: '', presetId: '' })
        .file,
    ).toBeTruthy()

    const csv = new File(['a,b'], 'backlog.csv', { type: 'text/csv' })
    expect(
      validateSourceFileForm({ file: csv, name: '', delimiter: '', encoding: '', presetId: '' }),
    ).toEqual({})

    const txt = new File(['a'], 'notes.txt', { type: 'text/plain' })
    expect(
      validateSourceFileForm({ file: txt, name: '', delimiter: '', encoding: '', presetId: '' })
        .file,
    ).toMatch(/xlsx/)
  })

  it('validates a Google Sheets link', () => {
    expect(
      validateGoogleSheetForm({ spreadsheetUrl: '', name: '', worksheetTitle: '', presetId: '' })
        .spreadsheet_url,
    ).toBeTruthy()
    expect(
      validateGoogleSheetForm({
        spreadsheetUrl:
          'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit',
        name: '',
        worksheetTitle: '',
        presetId: '',
      }),
    ).toEqual({})
  })

  it('formats size, delimiter and warnings', () => {
    expect(formatFileSize(1536)).toBe('1.5 КБ')
    expect(getDelimiterLabel('semicolon')).toBe('Точка с запятой')
    expect(getDelimiterLabel(';')).toBe('Точка с запятой')
    expect(normalizeWarnings([{ code: 'BOM_DETECTED', message: 'BOM' }])).toEqual([
      { code: 'BOM_DETECTED', message: 'BOM' },
    ])
    expect(getWarningText({ code: 'RAGGED_ROWS', message: '' })).toMatch(/колонок/)
  })
})
