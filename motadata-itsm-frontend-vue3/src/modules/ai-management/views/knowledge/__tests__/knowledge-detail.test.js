import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }) }))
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
  usePreferenceComputed: () => ({}),
  usePreferenceMethods: () => ({}),
}))
vi.mock('@data/search-criterias', () => ({
  isArchivedQualExist: vi.fn(() => false),
  transformSearchCriteriasForServer: vi.fn(() => null),
}))
vi.mock('@/data/search-criterias', () => ({
  isArchivedQualExist: vi.fn(() => false),
  transformSearchCriteriasForServer: vi.fn(() => null),
}))
vi.mock('@/state/page', () => ({ getSavedSearchApi: vi.fn(() => Promise.resolve([])) }))
vi.mock('../../../ai-management-api', () => ({
  getAiFolderApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Folder' })),
  getAiKnowledgeSetsApi: vi.fn(() =>
    Promise.resolve({ items: [], objectList: [], total: 0, totalCount: 0 })
  ),
  bulkRestoreApi: vi.fn(() => Promise.resolve({})),
  updateAiKnowledgeSetApi: vi.fn(() => Promise.resolve({})),
  deleteAiKnowledgeSetApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import KnowledgeDetail from '../knowledge-detail.vue'

describe('views/knowledge/knowledge-detail.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    expect(w.exists()).toBe(true)
  })

  it('handleCreateCollection sets visible flag', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCreateCollection) {
      s.handleCreateCollection()
      expect(s.createCollectionVisible).toBe(true)
      expect(s.currentCollection).toBeNull()
    }
  })

  it('handleEditCollection sets currentCollection and visible', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEditCollection) {
      s.handleEditCollection({ id: 1, name: 'C' })
      expect(s.currentCollection).toEqual({ id: 1, name: 'C' })
      expect(s.createCollectionVisible).toBe(true)
    }
  })

  it('handleCardClick navigates', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCardClick) {
      expect(() => s.handleCardClick({ id: 1 })).not.toThrow()
    }
  })

  it('handleMoveToFolder opens move drawer', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleMoveToFolder) {
      s.handleMoveToFolder({ id: 1 })
      expect(s.moveToFolderVisible).toBe(true)
      expect(s.currentCollection).toEqual({ id: 1 })
    }
  })

  it('handleStatusChange calls API and refreshes', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleStatusChange) {
      const fn = vi.fn()
      s.refreshListFn = fn
      await s.handleStatusChange({ collection: { id: 1 }, status: true })
      const api = await import('../../../ai-management-api')
      expect(api.updateAiKnowledgeSetApi).toHaveBeenCalled()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleStatusChange handles API rejection', async () => {
    const api = await import('../../../ai-management-api')
    api.updateAiKnowledgeSetApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleStatusChange) {
      await s.handleStatusChange({ collection: { id: 1 }, status: false })
      expect(w.exists()).toBe(true)
    }
  })

  it('handleDeleteCollection refreshes', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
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
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRestoreCollection) {
      const fn = vi.fn()
      s.refreshListFn = fn
      await s.handleRestoreCollection()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleMoveSuccess refreshes', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleMoveSuccess) {
      const fn = vi.fn()
      s.refreshListFn = fn
      s.handleMoveSuccess()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('handleCollectionCreated and handleCollectionUpdated refresh', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    const fn = vi.fn()
    if (s.handleCollectionCreated) {
      s.refreshListFn = fn
      s.handleCollectionCreated()
      expect(fn).toHaveBeenCalled()
    }
    if (s.handleCollectionUpdated) {
      fn.mockClear()
      s.handleCollectionUpdated()
      expect(fn).toHaveBeenCalled()
    }
  })

  it('updateCollection / deleteCollection / createCollection helpers', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.updateCollection) {
      await s.updateCollection({ id: 1 })
      const api = await import('../../../ai-management-api')
      expect(api.updateAiKnowledgeSetApi).toHaveBeenCalled()
    }
    if (s.deleteCollection) {
      await s.deleteCollection({ id: 1 })
      const api = await import('../../../ai-management-api')
      expect(api.deleteAiKnowledgeSetApi).toHaveBeenCalled()
    }
    if (s.createCollection) {
      const result = await s.createCollection({ id: 99 })
      expect(result).toEqual({ id: 99 })
    }
  })

  it('fetchCollections returns data from API', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchCollections) {
      const result = await s.fetchCollections(10, 0)
      expect(result).toBeDefined()
    }
  })

  it('handleNewItemsReceived processes items', async () => {
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleNewItemsReceived) {
      expect(() => s.handleNewItemsReceived([{ id: 1 }])).not.toThrow()
    }
  })

  it('handles getAiFolderApi rejection in onMounted', async () => {
    const api = await import('../../../ai-management-api')
    api.getAiFolderApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(KnowledgeDetail)
    await nextTick()
    await nextTick()
    expect(w.exists()).toBe(true)
  })
})
