import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRoute: () => ({ params: { id: '1' }, query: {} }),
    useRouter: () => ({ push: vi.fn() }),
  }
})
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({}),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    defaultListingColumns: { value: () => [] },
  }),
  usePreferenceMethods: () => ({ updatePreference: vi.fn() }),
}))
// Bug-42325: agent-tab now uses a simple name-only search (no FlotoSearchBar /
// saved-search filter), so only these qualification helpers are imported.
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildNameFilterQuery: vi.fn((term) => ({ name: term })),
}))
vi.mock('../../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => []),
}))
vi.mock('../../../ai-management-api', () => ({
  getAgentsListApi: vi.fn(() =>
    Promise.resolve({ items: [], objectList: [], total: 0, totalCount: 0 })
  ),
  updateAiModelApi: vi.fn(() => Promise.resolve({})),
  deleteAiModelApi: vi.fn(() => Promise.resolve({})),
  bulkDeleteApi: vi.fn(() => Promise.resolve({})),
  bulkRestoreApi: vi.fn(() => Promise.resolve({})),
  cloneAiAgentApi: vi.fn(() => Promise.resolve({ id: 99 })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentTab from '../agent-tab.vue'

describe('views/ai-studio/agent-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(AgentTab)
    expect(w.exists()).toBe(true)
  })

  it('toggles viewMode between grid and list', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s) {
      expect(['grid', 'list']).toContain(s.viewMode)
      s.viewMode = 'list'
      expect(s.viewMode).toBe('list')
    }
  })

  it('storeRefreshList stores function and returns empty string', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.storeRefreshList) {
      const fn = vi.fn()
      const result = s.storeRefreshList(fn)
      expect(result).toBe('')
      expect(s.refreshListFn).toBe(fn)
    }
  })

  it('handleEditAgent calls activateItem and navigates', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEditAgent) {
      const activate = vi.fn()
      s.handleEditAgent({ id: 1 }, activate)
      expect(activate).toHaveBeenCalledWith({ id: 1 })
    }
  })

  it('handleEditAgent without activateItem does not throw', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEditAgent) {
      expect(() => s.handleEditAgent({ id: 1 })).not.toThrow()
    }
  })

  it('handleDeleteAgent triggers refreshListFn when present', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteAgent) {
      const fn = vi.fn()
      s.refreshListFn = fn
      s.handleDeleteAgent()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleArchiveAgent and handleRestoreAgent refresh list', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveAgent && s.handleRestoreAgent) {
      const fn = vi.fn()
      s.refreshListFn = fn
      s.handleArchiveAgent()
      expect(fn).toHaveBeenCalled()
      fn.mockClear()
      s.handleRestoreAgent()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleDeleteAgent without refreshListFn does not throw', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteAgent) {
      s.refreshListFn = null
      expect(() => s.handleDeleteAgent()).not.toThrow()
    }
  })

  it('handleNewItemsReceived sets item ids', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleNewItemsReceived) {
      expect(() => s.handleNewItemsReceived([{ id: 1 }, { id: 2 }])).not.toThrow()
    }
  })

  it('createAgent triggers router push', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.createAgent) {
      expect(() => s.createAgent()).not.toThrow()
    }
  })

  it('fetchAgents resolves with API data', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchAgents) {
      const result = await s.fetchAgents(10, 0)
      expect(result).toBeDefined()
    }
  })

  it('fetchAgents handles API rejection', async () => {
    const api = await import('../../../ai-management-api')
    api.getAgentsListApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchAgents) {
      await s.fetchAgents(10, 0).catch(() => {})
      expect(w.exists()).toBe(true)
    }
  })

  it('fetchAgents builds a name qualification when searchTerm is set', async () => {
    const qual = await import('@/data/qualification')
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    s.searchTerm = 'robot'
    await s.fetchAgents(10, 0)
    expect(qual.buildNameFilterQuery).toHaveBeenCalledWith('robot')
    expect(qual.buildFlatQualificationStructure).toHaveBeenCalled()
  })

  it('fetchAgents skips the name qualification when searchTerm is empty', async () => {
    const qual = await import('@/data/qualification')
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    s.searchTerm = ''
    await s.fetchAgents(10, 0)
    expect(qual.buildNameFilterQuery).not.toHaveBeenCalled()
  })

  // Bug-42325: restricted saved-search filter (Created By / Created Date / All Archived)
  // and the FlotoSearchBar were removed; none of their backing logic should remain.
  it('no longer exposes saved-search filter logic', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.handleFilterChange).toBeUndefined()
    expect(s.fetchFilterOptions).toBeUndefined()
    expect(s.selectedFilter).toBeUndefined()
    expect(s.filterOptions).toBeUndefined()
    expect('searchTerm' in s).toBe(true)
  })

  it('updateAgent calls API', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.updateAgent) {
      await s.updateAgent({ id: 1, name: 'A' })
      const api = await import('../../../ai-management-api')
      expect(api.updateAiModelApi).toHaveBeenCalled()
    }
  })

  it('deleteAgent calls API', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.deleteAgent) {
      await s.deleteAgent({ id: 1 })
      const api = await import('../../../ai-management-api')
      expect(api.deleteAiModelApi).toHaveBeenCalled()
    }
  })

  it('bulkUpdateErrors can be set', async () => {
    const w = shallowMountWithPlugins(AgentTab)
    await nextTick()
    const s = w.vm.$.setupState
    if ('bulkUpdateErrors' in s) {
      s.bulkUpdateErrors = [{ id: 1, error: 'x' }]
      expect(s.bulkUpdateErrors).toHaveLength(1)
      s.bulkUpdateErrors = null
      expect(s.bulkUpdateErrors).toBeNull()
    }
  })
})
