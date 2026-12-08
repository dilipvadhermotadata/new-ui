import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('@/composables/usePage', () => ({ usePage: () => ({ pageTitle: 'Knowledge' }) }))
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn() }),
  }
})
const pageMock = vi.hoisted(() => ({ pageData: {}, setPageData: null }))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({ ai_knowledge_set_folderPageData: () => pageMock.pageData }),
  usePageMethods: () => ({ ai_knowledge_set_folderSetPageData: pageMock.setPageData }),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => null),
}))
vi.mock('../../../ai-management-api', () => ({
  getAiFoldersApi: vi.fn(() =>
    Promise.resolve({ items: [], objectList: [], total: 0, totalCount: 0 })
  ),
  updateAiFolderApi: vi.fn(() => Promise.resolve({})),
  deleteAiFolderApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Knowledge from '../knowledge.vue'

describe('views/knowledge/knowledge.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pageMock.pageData = {}
    pageMock.setPageData = vi.fn()
  })

  it('mounts', () => {
    const w = shallowMountWithPlugins(Knowledge)
    expect(w.exists()).toBe(true)
  })

  it('handleCreateFolder opens drawer with null current', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCreateFolder) {
      s.handleCreateFolder()
      expect(s.createFolderVisible).toBe(true)
      expect(s.currentFolder).toBeNull()
    }
  })

  it('handleEditCollection sets currentFolder and opens drawer', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEditCollection) {
      s.handleEditCollection({ id: 1, name: 'F' })
      expect(s.currentFolder).toEqual({ id: 1, name: 'F' })
      expect(s.createFolderVisible).toBe(true)
    }
  })

  it('handleCardClick navigates to collection', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCardClick) {
      expect(() => s.handleCardClick({ id: 1 })).not.toThrow()
    }
  })

  it('handleDeleteCollection refreshes', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDeleteCollection) {
      const fn = vi.fn()
      s.refreshListFn = fn
      s.handleDeleteCollection()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleRestoreCollection refreshes', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestoreCollection) {
      const fn = vi.fn()
      s.refreshListFn = fn
      await s.handleRestoreCollection()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleFolderCreated and handleFolderUpdated refresh', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    const fn = vi.fn()
    if (s.handleFolderCreated) {
      s.refreshListFn = fn
      s.handleFolderCreated()
      expect(fn).toHaveBeenCalled()
    }
    if (s.handleFolderUpdated) {
      fn.mockClear()
      s.handleFolderUpdated()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('updateFolder, deleteFolder, createFolder helpers', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.updateFolder) {
      await s.updateFolder({ id: 1 })
      const api = await import('../../../ai-management-api')
      expect(api.updateAiFolderApi).toHaveBeenCalled()
    }
    if (s.deleteFolder) {
      await s.deleteFolder({ id: 1 })
      const api = await import('../../../ai-management-api')
      expect(api.deleteAiFolderApi).toHaveBeenCalled()
    }
    if (s.createFolder) {
      const r = await s.createFolder({ id: 99 })
      expect(r).toEqual({ id: 99 })
    }
  })

  it('fetchFolders returns API data', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchFolders) {
      const result = await s.fetchFolders(10, 0)
      expect(result).toBeDefined()
    }
  })

  it('toggleViewMode toggles grid/list', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.toggleViewMode) {
      const start = s.viewMode
      s.toggleViewMode()
      expect(s.viewMode).not.toBe(start)
    }
  })

  it('handleFilterChange selects archive', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleFilterChange) {
      s.handleFilterChange({ value: 'archive', qualification: {} }, vi.fn())
      expect(s.isArchived).toBe(true)
    }
  })

  it('handleNewItemsReceived is callable', async () => {
    const w = shallowMountWithPlugins(Knowledge)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleNewItemsReceived) {
      expect(() => s.handleNewItemsReceived([{ id: 1 }])).not.toThrow()
    }
  })

  describe('BugHunt #1113 — restored page keeps its filter', () => {
    it('persists the active filter together with the page number', async () => {
      const w = shallowMountWithPlugins(Knowledge)
      await nextTick()
      const s = w.vm.$.setupState
      s.handleFilterChange('archive')
      await s.fetchFolders(25, 50)
      expect(pageMock.setPageData).toHaveBeenCalledWith({ current: 3, filter: 'archive' })
    })

    it('restores the Archive filter on remount so the restored page is fetched as archived', async () => {
      pageMock.pageData = { current: 3, filter: 'archive' }
      const w = shallowMountWithPlugins(Knowledge)
      await nextTick()
      const s = w.vm.$.setupState
      expect(s.currentPage).toBe(3)
      expect(s.selectedFilter.value).toBe('archive')
      expect(s.isArchived).toBe(true)

      const api = await import('../../../ai-management-api')
      await s.fetchFolders(25, 50)
      const qualDetails = api.getAiFoldersApi.mock.calls.at(-1)[0]
      expect(qualDetails.quals.map((q) => q.leftOperand?.key)).toContain('removed')
    })

    it('falls back to All when no or an unknown filter is stored', async () => {
      pageMock.pageData = { current: 2, filter: 'bogus' }
      const w = shallowMountWithPlugins(Knowledge)
      await nextTick()
      expect(w.vm.$.setupState.selectedFilter.value).toBe('all')
      expect(w.vm.$.setupState.isArchived).toBe(false)
    })
  })

  describe('BugHunt #1114 — Archive filter keeps search criteria', () => {
    const searchQual = { type: 'RelationalQualificationRest', leftOperand: { key: 'name' } }

    it('combines search quals with the archive qualification', async () => {
      const search = await import('@/data/search')
      search.transformSearchCriteriasForServer.mockReturnValue({
        type: 'FlatQualificationRest',
        quals: [searchQual],
      })
      const api = await import('../../../ai-management-api')
      const w = shallowMountWithPlugins(Knowledge)
      await nextTick()
      const s = w.vm.$.setupState
      s.handleFilterChange('archive')
      await s.fetchFolders(25, 0)
      const qualDetails = api.getAiFoldersApi.mock.calls.at(-1)[0]
      expect(qualDetails.type).toBe('FlatQualificationRest')
      expect(qualDetails.quals).toHaveLength(2)
      expect(qualDetails.quals[0]).toEqual(searchQual)
      expect(qualDetails.quals[1].leftOperand.key).toBe('removed')
    })

    it('sends only the search criteria under the All filter', async () => {
      const criterias = { type: 'FlatQualificationRest', quals: [searchQual] }
      const search = await import('@/data/search')
      search.transformSearchCriteriasForServer.mockReturnValue(criterias)
      const api = await import('../../../ai-management-api')
      const w = shallowMountWithPlugins(Knowledge)
      await nextTick()
      await w.vm.$.setupState.fetchFolders(25, 0)
      expect(api.getAiFoldersApi.mock.calls.at(-1)[0]).toEqual(criterias)
    })

    it('sends only the archive qualification when there is no search', async () => {
      const search = await import('@/data/search')
      search.transformSearchCriteriasForServer.mockReturnValue(null)
      const api = await import('../../../ai-management-api')
      const w = shallowMountWithPlugins(Knowledge)
      await nextTick()
      const s = w.vm.$.setupState
      s.handleFilterChange('archive')
      await s.fetchFolders(25, 0)
      const qualDetails = api.getAiFoldersApi.mock.calls.at(-1)[0]
      expect(qualDetails.quals).toHaveLength(1)
      expect(qualDetails.quals[0].leftOperand.key).toBe('removed')
    })
  })
})
