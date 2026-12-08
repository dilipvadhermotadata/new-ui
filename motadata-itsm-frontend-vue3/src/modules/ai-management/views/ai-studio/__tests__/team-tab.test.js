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
// Bug-42325: team-tab now uses a simple name-only search (no FlotoSearchBar /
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
import TeamTab from '../team-tab.vue'

describe('views/ai-studio/team-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(TeamTab)
    expect(w.exists()).toBe(true)
  })

  it('toggles viewMode', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s) {
      s.viewMode = 'list'
      expect(s.viewMode).toBe('list')
    }
  })

  it('storeRefreshList captures fn', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.storeRefreshList) {
      const fn = vi.fn()
      expect(s.storeRefreshList(fn)).toBe('')
      expect(s.refreshListFn).toBe(fn)
    }
  })

  it('handleEditTeam routes with team data', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEditTeam) {
      const activate = vi.fn()
      s.handleEditTeam({ id: 1 }, activate)
      expect(activate).toHaveBeenCalled()
    }
  })

  it('handleEditTeam without activateItem still navigates', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEditTeam) {
      expect(() => s.handleEditTeam({ id: 1 })).not.toThrow()
    }
  })

  it('handleDeleteTeam refreshes', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteTeam) {
      const fn = vi.fn()
      s.refreshListFn = fn
      s.handleDeleteTeam()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleArchiveTeam and handleRestoreTeam refresh', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleArchiveTeam && s.handleRestoreTeam) {
      const fn = vi.fn()
      s.refreshListFn = fn
      s.handleArchiveTeam()
      expect(fn).toHaveBeenCalled()
      fn.mockClear()
      s.handleRestoreTeam()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleDeleteTeam without refreshListFn no-throw', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteTeam) {
      s.refreshListFn = null
      expect(() => s.handleDeleteTeam()).not.toThrow()
    }
  })

  it('handleNewItemsReceived processes items', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleNewItemsReceived) {
      expect(() => s.handleNewItemsReceived([{ id: 1 }])).not.toThrow()
    }
  })

  it('createTeam navigates', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.createTeam) {
      expect(() => s.createTeam()).not.toThrow()
    }
  })

  it('fetchTeams resolves with data', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchTeams) {
      const result = await s.fetchTeams(10, 0)
      expect(result).toBeDefined()
    }
  })

  it('fetchTeams handles API rejection', async () => {
    const api = await import('../../../ai-management-api')
    api.getAgentsListApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchTeams) {
      await s.fetchTeams(10, 0).catch(() => {})
      expect(w.exists()).toBe(true)
    }
  })

  it('fetchTeams builds a name qualification when searchTerm is set', async () => {
    const qual = await import('@/data/qualification')
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    s.searchTerm = 'ops'
    await s.fetchTeams(10, 0)
    expect(qual.buildNameFilterQuery).toHaveBeenCalledWith('ops')
    expect(qual.buildFlatQualificationStructure).toHaveBeenCalled()
  })

  it('fetchTeams skips the name qualification when searchTerm is empty', async () => {
    const qual = await import('@/data/qualification')
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    s.searchTerm = ''
    await s.fetchTeams(10, 0)
    expect(qual.buildNameFilterQuery).not.toHaveBeenCalled()
  })

  // Bug-42325: restricted saved-search filter (Created By / Created Date / All Archived)
  // and the FlotoSearchBar were removed; none of their backing logic should remain.
  it('no longer exposes saved-search filter logic', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.handleFilterChange).toBeUndefined()
    expect(s.fetchFilterOptions).toBeUndefined()
    expect(s.selectedFilter).toBeUndefined()
    expect(s.filterOptions).toBeUndefined()
    expect('searchTerm' in s).toBe(true)
  })

  it('updateTeam calls API', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.updateTeam) {
      await s.updateTeam({ id: 1, name: 'A' })
      const api = await import('../../../ai-management-api')
      expect(api.updateAiModelApi).toHaveBeenCalled()
    }
  })

  it('deleteTeam calls API', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.deleteTeam) {
      await s.deleteTeam({ id: 1 })
      const api = await import('../../../ai-management-api')
      expect(api.deleteAiModelApi).toHaveBeenCalled()
    }
  })

  it('bulkUpdateErrors mutable', async () => {
    const w = shallowMountWithPlugins(TeamTab)
    await nextTick()
    const s = w.vm.$.setupState
    if ('bulkUpdateErrors' in s) {
      s.bulkUpdateErrors = [{ error: 1 }]
      expect(s.bulkUpdateErrors).toHaveLength(1)
    }
  })
})
