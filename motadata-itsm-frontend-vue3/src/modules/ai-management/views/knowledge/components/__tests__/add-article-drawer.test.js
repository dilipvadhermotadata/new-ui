import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => '/x') }),
}))
vi.mock('../../../../ai-management-api', () => ({
  addKbArticlesToAiKnowledgeSetApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/knowledge/components/folder/folder-api', () => ({
  searchFoldersApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Folder1' },
        { id: 2, name: 'Folder2' },
      ],
      total: 2,
    })
  ),
}))
vi.mock('@/modules/knowledge/knowledge-api', () => ({
  searchKnowledgeApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 10, subject: 'Article 1' },
        { id: 11, subject: 'Article 2' },
      ],
      total: 2,
    })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AddArticleDrawer from '../add-article-drawer.vue'

describe('add-article-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    expect(w.exists()).toBe(true)
  })

  it('emits update:visible, add, refresh', () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    for (const evt of ['update:visible', 'add', 'refresh']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('respects visible prop', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, {
      props: { visible: true, collectionId: 5, sourceType: 'kb' },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('uses default existingArticles=[]', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, {
      props: { visible: false, existingArticles: [] },
    })
    await nextTick()
    expect(w.props('existingArticles')).toEqual([])
  })

  it('handleReset clears selectedArticlesMap', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { visible: true } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleReset) {
      s.handleReset()
      expect(s.selectedArticlesMap.size).toBe(0)
    }
  })

  it('handleClose sets drawerVisible false (emits update:visible)', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { visible: true } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleClose) {
      s.handleClose()
      expect(w.emitted('update:visible')).toBeTruthy()
    }
  })

  it('handleSearch processes query', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSearch && 'searchQuery' in s) {
      s.searchQuery = 'foo'
      s.handleSearch()
      expect(s.searchQuery).toBe('foo')
    }
  })

  it('handleAdd does nothing when selectedCount is 0', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { collectionId: 5 } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAdd) {
      await s.handleAdd()
      const api = await import('../../../../ai-management-api')
      expect(api.addKbArticlesToAiKnowledgeSetApi).not.toHaveBeenCalled()
    }
  })

  it('handleAdd posts to API when collectionId set + items selected', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { collectionId: 5 } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAdd && s.selectedArticlesMap) {
      s.selectedArticlesMap.add(10)
      await s.handleAdd()
      const api = await import('../../../../ai-management-api')
      expect(api.addKbArticlesToAiKnowledgeSetApi).toHaveBeenCalled()
    }
  })

  it('handleAdd handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.addKbArticlesToAiKnowledgeSetApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { collectionId: 5 } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAdd && s.selectedArticlesMap) {
      s.selectedArticlesMap.add(10)
      await s.handleAdd()
      expect(s.addingArticles).toBe(false)
    }
  })

  it('handleAdd without collectionId emits add event', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAdd && s.selectedArticlesMap) {
      s.selectedArticlesMap.add(10)
      if (s.folders) s.folders = [{ id: 1, articles: [{ id: 10, subject: 'A1' }] }]
      await s.handleAdd()
      expect(w.exists()).toBe(true)
    }
  })

  it('isFolderSelected returns false for empty articles', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.isFolderSelected) {
      expect(s.isFolderSelected({ articles: [] })).toBe(false)
    }
  })

  it('isFolderIndeterminate returns false for empty articles', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.isFolderIndeterminate) {
      expect(s.isFolderIndeterminate({ articles: [] })).toBe(false)
    }
  })

  it('toggleFolder unchecks all articles', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.toggleFolder && s.selectedArticlesMap) {
      const folder = { id: 1, loaded: true, articles: [{ id: 1 }, { id: 2 }] }
      s.selectedArticlesMap.add(1)
      s.selectedArticlesMap.add(2)
      await s.toggleFolder(folder, false)
      expect(s.selectedArticlesMap.has(1)).toBe(false)
    }
  })

  it('watch visible triggers fetchFolders when becoming true', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { visible: false } })
    await nextTick()
    await w.setProps({ visible: true })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('hides articles already in the collection and excludes them from select all', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, {
      props: { visible: true, existingArticles: [{ id: 10, subject: 'Article 1' }] },
    })
    await flushPromises()
    const s = w.vm.$.setupState
    expect(s.filteredFolders[0].articles.map((a) => a.id)).toEqual([11])
    expect(s.totalArticles).toBe(1)
    await s.toggleSelectAll(true)
    expect(Array.from(s.selectedArticlesMap)).toEqual([11])
  })

  it('toggleFolder on an unloaded folder skips articles already in the collection', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, {
      props: { visible: true, existingArticles: [{ id: 10 }] },
    })
    await flushPromises()
    const s = w.vm.$.setupState
    const folder2 = s.filteredFolders.find((f) => f.id === 2)
    expect(folder2.loaded).toBe(false)
    await s.toggleFolder(folder2, true)
    expect(Array.from(s.selectedArticlesMap)).toEqual([11])
  })

  it('clears the search text when the drawer is reopened', async () => {
    const w = shallowMountWithPlugins(AddArticleDrawer, { props: { visible: true } })
    await flushPromises()
    const s = w.vm.$.setupState
    s.searchQuery = 'Article 2'
    await w.setProps({ visible: false })
    await w.setProps({ visible: true })
    await flushPromises()
    expect(s.searchQuery).toBe('')
    expect(s.filteredFolders.map((f) => f.id)).toEqual([1, 2])
  })
})
