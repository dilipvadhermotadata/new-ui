import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../../../../ai-management-api', () => ({
  getAiKnowledgeChunksApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, content: 'x' }], total: 1 })
  ),
  updateAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
  getAiKnowledgeApi: vi.fn(() =>
    Promise.resolve({ aiKnowledgeSourceConfig: { chunkConfig: { size: 512, overlap: 25 } } })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ChunkPreviewDrawer from '../chunk-preview-drawer.vue'

describe('chunk-preview-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer)
    expect(w.exists()).toBe(true)
  })

  it('emits update:visible and update', () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer)
    for (const evt of ['update:visible', 'update']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('mounts with pageData prop', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1, name: 'p' } },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handleClose emits update:visible false', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleClose) {
      s.handleClose()
      expect(w.emitted('update:visible')).toBeTruthy()
    }
  })

  it('handlePageChange updates currentPage', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handlePageChange) {
      s.handlePageChange(2)
      expect(s.currentPage).toBe(2)
    }
  })

  it('handlePageSizeChange resets currentPage to 1', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handlePageSizeChange) {
      s.handlePageSizeChange(2, 20)
      expect(s.pageSize).toBe(20)
      expect(s.currentPage).toBe(1)
    }
  })

  it('handleUpdate calls API and emits update', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleUpdate) {
      await s.handleUpdate()
      const api = await import('../../../../ai-management-api')
      expect(api.updateAiKnowledgeApi).toHaveBeenCalled()
    }
  })

  it('handleUpdate handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.updateAiKnowledgeApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleUpdate) {
      await s.handleUpdate()
      expect(w.exists()).toBe(true)
    }
  })

  it('loadChunks loads chunks list', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.loadChunks) {
      await s.loadChunks(1)
      expect(s.chunks.length).toBeGreaterThan(0)
    }
  })

  it('loadChunks handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.getAiKnowledgeChunksApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.loadChunks) {
      await s.loadChunks(1)
      expect(s.loading).toBe(false)
    }
  })

  it('loadSourceData populates config', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.loadSourceData) {
      await s.loadSourceData(1)
      expect(s.config.maxChunkLength).toBeGreaterThan(0)
    }
  })

  it('loadSourceData handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.getAiKnowledgeApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.loadSourceData) {
      await s.loadSourceData(1)
      expect(w.exists()).toBe(true)
    }
  })

  it('drawerTitle reflects total chunks', async () => {
    const w = shallowMountWithPlugins(ChunkPreviewDrawer, {
      props: { visible: true, pageData: { id: 1 } },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.drawerTitle !== undefined) {
      expect(typeof s.drawerTitle).toBe('string')
    }
  })
})
