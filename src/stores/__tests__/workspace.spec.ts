import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useWorkspaceStore } from '@/stores/workspace'

describe('workspace roles', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('lets owners and admins publish while editors only edit drafts', () => {
    const store = useWorkspaceStore()

    store.setCurrentRole('Owner')
    expect(store.isWorkspaceAdmin).toBe(true)
    expect(store.canManageSources).toBe(true)

    store.setCurrentRole('Admin')
    expect(store.isWorkspaceAdmin).toBe(true)

    store.setCurrentRole('Editor')
    expect(store.isWorkspaceAdmin).toBe(false)
    expect(store.canManageSources).toBe(true)

    store.setCurrentRole('Viewer')
    expect(store.isWorkspaceAdmin).toBe(false)
    expect(store.canManageSources).toBe(false)
  })
})
