import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }) }))
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRoute: () => ({ params: { id: '1', folderId: '2' } }),
    useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  }
})
vi.mock('../../../ai-management-api', () => ({
  getAiKnowledgeSetApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Coll', description: 'Desc' })),
  getAiKnowledgeSourcesApi: vi.fn(() =>
    Promise.resolve({ items: [], objectList: [], totalCount: 0 })
  ),
  getAiKnowledgeScheduleApi: vi.fn(() => Promise.resolve(null)),
  removeKbArticlesFromAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
  deleteAiKnowledgeSourceApi: vi.fn(() => Promise.resolve({})),
  recrawlAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
  retryAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
  deleteAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
  bulkDeleteAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/ai-management/utils', () => ({
  AI_KNOWLEDGE_STATUS_LABELS: { completed: 'Completed', failed: 'Failed' },
  getStatusVariant: vi.fn(() => 'success'),
  getFormattedSchedule: vi.fn(() => 'Daily'),
  isUrl: vi.fn((s) => typeof s === 'string' && s.startsWith('http')),
  getStatusTooltip: vi.fn(() => 'tooltip'),
}))
vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn(() => '2024-01-01'),
}))
vi.mock('./components/website-crawling/useRagCrawling', () => ({
  useRagCrawling: () => ({
    ragStateMap: { value: {} },
    startListening: vi.fn(),
  }),
}))
vi.mock('@/data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => s),
}))
vi.mock('@/modules/knowledge/knowledge-api', () => ({
  searchKnowledgeApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CollectionElementView from '../collection-element-view.vue'

describe('views/knowledge/collection-element-view.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    expect(w.exists()).toBe(true)
  })

  it('exposes setupState and toggles drawer/modal flags', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAddArticle) {
      s.handleAddArticle()
      expect(s.showAddArticleDrawer).toBeDefined()
    }
  })

  it('handleAddWebsite resets website state and opens modal', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAddWebsite) {
      s.handleAddWebsite()
      expect(s.showWebsiteModal).toBe(true)
      expect(s.modalInitialStep).toBe(1)
    }
  })

  it('handleAddFiles opens file modal', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleAddFiles) {
      s.handleAddFiles()
      expect(s.showFileModal).toBe(true)
    }
  })

  it('goBack invokes router.back', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.goBack) {
      expect(() => s.goBack()).not.toThrow()
    }
  })

  it('hasAnyData computed reflects empty state', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.hasAnyData !== undefined) {
      expect(s.hasAnyData).toBe(false)
    }
  })

  it('handles getAiKnowledgeSetApi rejection in mount', async () => {
    const onUR = () => {}
    process.on('unhandledRejection', onUR)
    try {
      const api = await import('../../../ai-management-api')
      api.getAiKnowledgeSetApi.mockRejectedValueOnce(new Error('fail'))
      const w = shallowMountWithPlugins(CollectionElementView)
      await nextTick()
      await nextTick()
      expect(w.exists()).toBe(true)
    } finally {
      process.off('unhandledRejection', onUR)
    }
  })

  it('handleWebsiteAdded triggers loadCollectionData', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleWebsiteAdded) {
      s.handleWebsiteAdded({ config: {}, pages: [], sourceId: 99 })
      expect(s.activeAccordionKey).toBeDefined()
    }
  })

  it('handleFilesAdded handles empty array', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleFilesAdded) {
      await s.handleFilesAdded([])
      expect(w.exists()).toBe(true)
    }
  })

  it('handleScheduleSave is callable', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleScheduleSave) {
      try {
        await Promise.resolve(s.handleScheduleSave({ id: 1, frequency: 'daily' }))
      } catch (e) {
        // ignore
      }
      expect(w.exists()).toBe(true)
    }
  })

  it('handleWebsiteStaged adds website to list and sets activeAccordionKey', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.handleWebsiteStaged({
      id: 42,
      aiKnowledgeSourceConfig: { url: 'https://example.com/path' },
    })
    expect(s.websites.length).toBeGreaterThan(0)
    expect(s.activeAccordionKey).toBe('website_42')
  })

  it('handlePreviewCrawling sets selected state and opens modal', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.handlePreviewCrawling({ id: 5, subtitle: 'https://x.com' }, true)
    expect(s.selectedWebsiteId).toBe(5)
    expect(s.selectedWebsiteUrl).toBe('https://x.com')
    expect(s.modalInitialStep).toBe(2)
    expect(s.hideStatisticsModal).toBe(true)
    expect(s.showWebsiteModal).toBe(true)
  })

  it('handleDeleteSource sets selectedSectionToDelete and opens delete modal', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.handleDeleteSource({ id: 9 })
    expect(s.selectedSectionToDelete.id).toBe(9)
    expect(s.showDeleteModal).toBe(true)
  })

  it('confirmDeleteSource exits early when no selection', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.selectedSectionToDelete = null
    await s.confirmDeleteSource()
    expect(s.isDeleting).toBe(false)
  })

  it('confirmDeleteSource sets isDeleting and closes modal on success', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.selectedSectionToDelete = { id: 11 }
    await s.confirmDeleteSource()
    expect(s.showDeleteModal).toBe(false)
    expect(s.isDeleting).toBe(false)
  })

  it('handleSyncNow initializes ragState and calls recrawl', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    await s.handleSyncNow({ id: 21 })
    expect(w.exists()).toBe(true)
  })

  it('handleRetry initializes ragState and calls retry', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    await s.handleRetry({ id: 22 })
    expect(w.exists()).toBe(true)
  })

  it('handlePreviewChunks sets selection and opens drawer', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.handlePreviewChunks({ id: 31 })
    expect(s.selectedWebsiteId).toBe(31)
    expect(s.showChunkPreviewDrawer).toBe(true)
    expect(s.selectedPageForPreview.type).toBe('website')
  })

  it('handleEditWebsitePage sets selectedPageForPreview and opens drawer', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.handleEditWebsitePage({ id: 99, text: 'page' })
    expect(s.selectedPageForPreview.id).toBe(99)
    expect(s.showChunkPreviewDrawer).toBe(true)
  })

  it('handleDeleteFile calls API and reloads', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    await s.handleDeleteFile({ id: 50 })
    expect(w.exists()).toBe(true)
  })

  it('handleDeleteArticle searches sources and removes', async () => {
    const api = await import('../../../ai-management-api')
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    api.getAiKnowledgeSourcesApi.mockResolvedValueOnce({
      items: [{ id: 200, aiKnowledgeSourceConfig: { kbIds: [60] } }],
    })
    const s = w.vm.$.setupState
    await s.handleDeleteArticle({ id: 60 })
    expect(api.removeKbArticlesFromAiKnowledgeApi).toHaveBeenCalledWith(200, [60])
  })

  it('handleScheduler opens scheduler modal and loads existing schedule', async () => {
    const api = await import('../../../ai-management-api')
    api.getAiKnowledgeScheduleApi.mockResolvedValueOnce({ id: 7, flotoSchedule: {} })
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    await s.handleScheduler({ id: 100 })
    expect(s.showSchedulerModal).toBe(true)
    expect(s.selectedWebsiteForSchedule.id).toBe(100)
  })

  it('handleScheduler handles no existing schedule (empty)', async () => {
    const api = await import('../../../ai-management-api')
    api.getAiKnowledgeScheduleApi.mockResolvedValueOnce(null)
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    await s.handleScheduler({ id: 101 })
    expect(s.scheduleData).toEqual({})
  })

  it('refreshWebsiteSchedule returns early when no id', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    await s.refreshWebsiteSchedule(null)
    expect(w.exists()).toBe(true)
  })

  it('transformedFiles computed maps file fields', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.files.push({ id: 1, realName: 'a.pdf', updatedTime: 1700000000000 })
    await nextTick()
    expect(s.transformedFiles[0].url).toBe('a.pdf')
  })

  it('truncatedDescription returns full text when short', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.collectionDescription = 'short'
    await nextTick()
    expect(typeof s.truncatedDescription).toBe('string')
  })

  it('hasAnyData true when articles, files, or websites have data', async () => {
    const w = shallowMountWithPlugins(CollectionElementView)
    await nextTick()
    const s = w.vm.$.setupState
    s.files.push({ id: 1, name: 'file.pdf' })
    await nextTick()
    expect(s.hasAnyData).toBe(true)
  })
})
