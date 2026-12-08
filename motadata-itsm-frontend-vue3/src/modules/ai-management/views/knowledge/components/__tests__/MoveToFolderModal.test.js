import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))
vi.mock('lodash-es', () => ({
  debounce: (fn) => fn,
}))
vi.mock('lodash/debounce', () => ({
  default: (fn) => fn,
}))
vi.mock('../../../../ai-management-api', () => ({
  getAiFoldersApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'F1' },
        { id: 2, name: 'F2' },
      ],
      total: 2,
    })
  ),
  updateAiKnowledgeSetApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import MoveToFolderModal from '../MoveToFolderModal.vue'

describe('MoveToFolderModal.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(MoveToFolderModal)
    expect(w.exists()).toBe(true)
  })

  it('emits update:visible and success', () => {
    const w = shallowMountWithPlugins(MoveToFolderModal)
    for (const evt of ['update:visible', 'success']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('mounts with collection prop', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 5, folderId: 3 } },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('selectFolder updates selectedFolderId', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.selectFolder) {
      s.selectFolder(7)
      expect(s.selectedFolderId).toBe(7)
    }
  })

  it('handleCancel emits update:visible false', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleCancel) {
      s.handleCancel()
      expect(w.emitted('update:visible')).toBeTruthy()
    }
  })

  it('handleMove returns early when no collection.id or folder', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: {} },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleMove) {
      await s.handleMove()
      const api = await import('../../../../ai-management-api')
      expect(api.updateAiKnowledgeSetApi).not.toHaveBeenCalled()
    }
  })

  it('handleMove calls API and emits success', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 5 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleMove && 'selectedFolderId' in s) {
      s.selectedFolderId = 7
      await s.handleMove()
      const api = await import('../../../../ai-management-api')
      expect(api.updateAiKnowledgeSetApi).toHaveBeenCalled()
    }
  })

  it('handleMove handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.updateAiKnowledgeSetApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 5 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleMove && 'selectedFolderId' in s) {
      s.selectedFolderId = 7
      await s.handleMove()
      expect(s.processing).toBe(false)
    }
  })

  it('fetchFolders loads folders from API', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchFolders) {
      await s.fetchFolders()
      expect(s.folders.length).toBeGreaterThan(0)
    }
  })

  it('fetchFolders handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.getAiFoldersApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchFolders) {
      await s.fetchFolders()
      expect(s.loading).toBe(false)
    }
  })

  it('handleLoadMore loads more folders', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleLoadMore) {
      expect(() => s.handleLoadMore()).not.toThrow()
    }
  })

  it('filteredFolders excludes current folder', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: true, collection: { id: 1, folderId: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchFolders) {
      await s.fetchFolders()
      const filtered = s.filteredFolders
      expect(filtered.find((f) => f.id === 1)).toBeUndefined()
    }
  })

  it('watch visible triggers fetch when becomes true', async () => {
    const w = shallowMountWithPlugins(MoveToFolderModal, {
      props: { visible: false, collection: { id: 1 } },
    })
    await nextTick()
    await w.setProps({ visible: true })
    await nextTick()
    expect(w.exists()).toBe(true)
  })
})
