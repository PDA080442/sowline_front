import { describe, expect, it } from 'vitest'

import { buildPlanTree, filterErrors, flattenPlan, groupErrorsByCode, isJobActive } from '@/models/imports'
import type { ImportValidationError, PublishPlanItem } from '@/types'

const item = (patch: Partial<PublishPlanItem>): PublishPlanItem => ({
  id: '1',
  row_id: 'r',
  parent_item_id: null,
  action: 'create',
  status: 'planned',
  sort_order: 0,
  depth: 0,
  local_key: '',
  parent_key: '',
  issue_type_id: '',
  issue_type_name: '',
  fields: {},
  sheet_name: '',
  row_index: 0,
  jira_issue_key: '',
  jira_issue_id: '',
  idempotency_key: '',
  attempt_count: 0,
  last_error: '',
  link_status: '',
  link_error: '',
  ...patch,
})

describe('import plan helpers', () => {
  it('nests plan items by parent and flattens them in order', () => {
    const tree = buildPlanTree([
      item({ id: 'child', parent_item_id: 'epic', sort_order: 2, issue_type_name: 'Story' }),
      item({ id: 'epic', sort_order: 1, issue_type_name: 'Epic' }),
    ])
    expect(tree.map((node) => node.issue_type_name)).toEqual(['Epic'])
    expect(flattenPlan(tree).map((node) => node.issue_type_name)).toEqual(['Epic', 'Story'])
  })

  it('filters and groups validation errors', () => {
    const errors = [
      { id: 'a', row_id: null, row_index: 1, severity: 'error', code: 'REQUIRED', field: 'summary', message: 'missing' },
      { id: 'b', row_id: null, row_index: 2, severity: 'warning', code: 'REQUIRED', field: '', message: 'soft' },
    ] satisfies ImportValidationError[]
    expect(filterErrors(errors, 'error')).toHaveLength(1)
    expect(groupErrorsByCode(errors)[0]?.items).toHaveLength(2)
  })

  it('treats queued and running jobs as still in progress', () => {
    expect(isJobActive('queued')).toBe(true)
    expect(isJobActive('running')).toBe(true)
    expect(isJobActive('succeeded')).toBe(false)
    expect(isJobActive('failed')).toBe(false)
    expect(isJobActive('cancelled')).toBe(false)
  })
})
