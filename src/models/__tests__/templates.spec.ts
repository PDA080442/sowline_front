import { describe, expect, it } from 'vitest'

import { mappingConfig, rulesToPayload, validateRuleDrafts, type RuleDraft } from '@/models/templates'

const rule = (patch: Partial<RuleDraft> = {}): RuleDraft => ({
  clientKey: 'story',
  name: 'Story',
  issueTypeId: '10001',
  issueTypeName: 'Story',
  parentClientKey: '',
  keyColumn: 'Key',
  parentColumn: '',
  filterMode: 'all',
  filterColumn: '',
  filterEquals: '',
  mappings: [
    {
      jiraFieldKey: 'summary',
      jiraFieldName: 'Summary',
      sourceKind: 'column',
      column: 'Summary',
      value: '',
      columnsText: '',
      separator: ' ',
      pairsText: '',
      lookupTableId: '',
      pipelineText: '',
    },
  ],
  ...patch,
})

describe('template rule drafts', () => {
  it('builds a column mapping payload', () => {
    const payload = rulesToPayload([rule()])
    expect(payload[0]).toMatchObject({
      client_key: 'story',
      issue_type_id: '10001',
      parent_client_key: null,
      row_filter: { match: 'all' },
    })
    expect(payload[0]?.mappings?.[0]?.config).toEqual({ column: 'Summary' })
  })

  it('builds enum and lookup configs', () => {
    const mapping = rule().mappings[0]
    if (!mapping) throw new Error('missing mapping')
    expect(
      mappingConfig({ ...mapping, sourceKind: 'enum_mapping', pairsText: 'High=Highest\nLow=Lowest' }),
    ).toEqual({ column: 'Summary', mapping: { High: 'Highest', Low: 'Lowest' } })
    expect(mappingConfig({ ...mapping, sourceKind: 'lookup', lookupTableId: 'table-1' })).toEqual({
      column: 'Summary',
      lookup_table_id: 'table-1',
    })
  })

  it('rejects an empty rule list and a missing issue type', () => {
    expect(validateRuleDrafts([])).toHaveProperty('rules')
    expect(validateRuleDrafts([rule({ issueTypeId: '' })])).toHaveProperty('rules.0.issueTypeId')
  })
})
