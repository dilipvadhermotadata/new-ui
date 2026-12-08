import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  back: vi.fn(),
  startListening: vi.fn(() => Promise.resolve()),
  subscribe: vi.fn(() => Promise.resolve()),
  ragStateMap: null,
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({}) }))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ params: { id: '7' } }),
  useRouter: () => ({ back: mocks.back }),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiKnowledgeSetApi: vi.fn(),
  getAiKnowledgeSourcesApi: vi.fn(),
  getAiKnowledgeScheduleApi: vi.fn(),
  removeKbArticlesFromAiKnowledgeApi: vi.fn(() => Promise.resolve()),
  recrawlAiKnowledgeApi: vi.fn(() => Promise.resolve()),
  retryAiKnowledgeApi: vi.fn(() => Promise.resolve()),
  deleteAiKnowledgeApi: vi.fn(() => Promise.resolve()),
  bulkDeleteAiKnowledgeApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/modules/ai-management/utils', () => ({
  AI_KNOWLEDGE_STATUS_LABELS: { crawling: 'Crawling', completed: 'Completed' },
  getStatusVariant: vi.fn(() => 'success'),
  getFormattedSchedule: vi.fn((s) => (s ? 'Daily' : null)),
  isUrl: vi.fn(() => false),
  getStatusTooltip: vi.fn(() => 'tip'),
}))
vi.mock('@/utils/date', () => ({ formatDateTime: vi.fn(() => 'DATE') }))
vi.mock(
  '@/modules/ai-management/views/knowledge/components/website-crawling/useRagCrawling',
  () => ({
    useRagCrawling: () => ({
      ragStateMap: mocks.ragStateMap,
      startListening: mocks.startListening,
      subscribe: mocks.subscribe,
    }),
  })
)
vi.mock('@/data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => ({ freq: s.flotoSchedule.freq })),
}))
vi.mock('@/modules/knowledge/knowledge-api', () => ({ searchKnowledgeApi: vi.fn() }))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...a) => ({ args: a })),
}))

import * as api from '@/modules/ai-management/ai-management-api'
import { searchKnowledgeApi } from '@/modules/knowledge/knowledge-api'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CollectionElementView from '../collection-element-view.vue'

const site = (id, extra = {}) => ({
  id,
  name: `n${id}`,
  url: `https://u${id}.com`,
  updatedTime: 1,
  lastAiKnowledgeProcessingStatus: 'Completed',
  aiKnowledgeSourceConfig: { url: `https://site${id}.com/a/b`, selectedPages: ['p1', 'p2'] },
  ...extra,
})

let sources
const mountView = async () => {
  const w = shallowMountWithPlugins(CollectionElementView, {
    global: {
      stubs: {
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoPageHeader: { template: '<div />' },
        FlotoScrollView: { template: '<div><slot /></div>' },
        FlotoNoData: { template: '<div class="no-data" />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MCollapse: { template: '<div class="collapse"><slot /></div>' },
        MCollapsePanel: { template: '<div class="panel" />' },
        MIcon: { template: '<i class="spinner" />' },
        ArticleTable: { template: '<div />', props: ['articles', 'showActions'] },
        WebsiteTable: { template: '<div />', props: ['pages'] },
        TestCollectionsPanel: { template: '<div />', props: ['datasetId'] },
        AddArticleDrawer: {
          name: 'AddArticleDrawer',
          template: '<div />',
          props: ['visible', 'collectionId'],
        },
        WebsiteCrawlingModal: {
          template: '<div />',
          props: ['visible', 'aiKnowledgeSetId', 'aiKnowledgeSourceId', 'url', 'initialStep'],
        },
        AddFileModal: {
          name: 'AddFileModal',
          template: '<div />',
          props: ['visible', 'collectionId'],
        },
        ChunkPreviewDrawer: { template: '<div />', props: ['visible', 'pageData'] },
        FlotoConfirmModal: { template: '<div />', props: ['open', 'processing'] },
        WebsiteCrawlingScheduleModal: { template: '<div />', props: ['open', 'modelValue'] },
      },
    },
  })
  await flushPromises()
  return w
}

describe('collection-element-view behavior', () => {
  let wrapper
  const state = () => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.ragStateMap = ref({})
    sources = { kb: [], floto_file: [], website: [] }
    api.getAiKnowledgeSetApi.mockResolvedValue({ name: 'Coll', description: 'Desc' })
    api.getAiKnowledgeSourcesApi.mockImplementation((_id, type) =>
      Promise.resolve({ items: sources[type] })
    )
    api.getAiKnowledgeScheduleApi.mockResolvedValue(null)
    searchKnowledgeApi.mockResolvedValue({ items: [] })
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  it('shows the empty state and no accordion when the collection has no sources', async () => {
    wrapper = await mountView()
    expect(wrapper.find('.no-data').exists()).toBe(true)
    expect(wrapper.find('.collapse').exists()).toBe(false)
    expect(state().collectionTitle).toBe('Coll')
  })

  it('shows the spinner while the initial load is pending', async () => {
    api.getAiKnowledgeSetApi.mockReturnValue(new Promise(() => {}))
    wrapper = shallowMountWithPlugins(CollectionElementView)
    expect(state().loading).toBe(true)
  })

  it('swallows a failed rag subscription', async () => {
    mocks.subscribe.mockRejectedValueOnce(new Error('ws'))
    wrapper = await mountView()
    expect(console.error).toHaveBeenCalledWith(
      '[CollectionElementView] rag subscribe failed:',
      expect.any(Error)
    )
  })

  it('stops loading and logs when the collection fetch fails', async () => {
    api.getAiKnowledgeSetApi.mockRejectedValue(new Error('x'))
    wrapper = await mountView()
    expect(state().loading).toBe(false)
    expect(console.error).toHaveBeenCalled()
  })

  it.each([
    ['short', 'short'],
    ['a'.repeat(150), 'a'.repeat(150)],
    ['a'.repeat(151), 'a'.repeat(150) + '...'],
  ])('truncates description %#', async (desc, expected) => {
    api.getAiKnowledgeSetApi.mockResolvedValue({ name: 'C', description: desc })
    wrapper = await mountView()
    expect(state().truncatedDescription).toBe(expected)
  })

  it('loads kb articles by kbIds, mapping createdTime and querying with an in-qualification', async () => {
    sources.kb = [
      { id: 1, aiKnowledgeSourceConfig: { kbIds: [10, 11] } },
      { id: 2, aiKnowledgeSourceConfig: { kbIds: [12] } },
      { id: 3 },
    ]
    searchKnowledgeApi.mockResolvedValue({ items: [{ id: 10, createdTime: 55 }] })
    wrapper = await mountView()
    expect(searchKnowledgeApi).toHaveBeenCalledWith(
      {},
      [{ args: ['knowledge.id', 'in', [10, 11, 12], 'long'] }],
      1000,
      0
    )
    expect(state().articles).toEqual([{ id: 10, createdTime: 55, createdAt: 55 }])
  })

  it('clears articles when kb sources carry no kbIds, without calling search', async () => {
    sources.kb = [{ id: 1 }]
    wrapper = await mountView()
    expect(searchKnowledgeApi).not.toHaveBeenCalled()
    expect(state().articles).toEqual([])
  })

  it('clears articles when the article search fails', async () => {
    sources.kb = [{ id: 1, aiKnowledgeSourceConfig: { kbIds: [1] } }]
    searchKnowledgeApi.mockRejectedValue(new Error('x'))
    wrapper = await mountView()
    expect(state().articles).toEqual([])
  })

  it('tolerates a search response without items', async () => {
    sources.kb = [{ id: 1, aiKnowledgeSourceConfig: { kbIds: [1] } }]
    searchKnowledgeApi.mockResolvedValue({})
    wrapper = await mountView()
    expect(state().articles).toEqual([])
  })

  it('maps websites newest first with host label, pages and staged flag', async () => {
    sources.website = [
      site(1),
      site(5, { inActive: true, aiKnowledgeSourceConfig: {}, name: 'noconfig' }),
    ]
    wrapper = await mountView()
    const [first, second] = state().websites
    expect(first).toMatchObject({
      id: 5,
      key: 'website_5',
      label: 'noconfig',
      subtitle: 'https://u5.com',
      isStaged: true,
      pages: [],
    })
    expect(second).toMatchObject({ id: 1, label: 'site1.com', subtitle: 'https://site1.com/a/b' })
    expect(second.pages).toEqual([
      { url: 'p1', lastAiKnowledgeProcessingStatus: 'Indexed', lastSync: 'DATE' },
      { url: 'p2', lastAiKnowledgeProcessingStatus: 'Indexed', lastSync: 'DATE' },
    ])
    expect(wrapper.find('.collapse').exists()).toBe(true)
  })

  it('attaches schedules on initial load and nulls them on missing or failed fetch', async () => {
    sources.website = [site(1), site(2), site(3)]
    api.getAiKnowledgeScheduleApi.mockImplementation((id) => {
      if (id === 1) return Promise.resolve({ id: 99, flotoSchedule: { freq: 'd' } })
      if (id === 2) return Promise.reject(new Error('x'))
      return Promise.resolve(null)
    })
    wrapper = await mountView()
    const byId = Object.fromEntries(state().websites.map((s) => [s.id, s.schedule]))
    expect(byId).toEqual({ 1: { freq: 'd', id: 99 }, 2: null, 3: null })
  })

  it.each([
    ['website', { schedulerEnabled: true }, 'every_day'],
    ['website', {}, null],
  ])('reloading %s sets schedule from schedulerEnabled', async (type, cfg, expected) => {
    wrapper = await mountView()
    sources.website = [site(1, { aiKnowledgeSourceConfig: { ...cfg, url: 'https://a.com' } })]
    await state().loadCollectionData(type)
    expect(state().websites[0].schedule).toBe(expected)
    expect(api.getAiKnowledgeSourcesApi).toHaveBeenLastCalledWith('7', 'website')
  })

  it('reloads only files for floto_file and only articles for kb', async () => {
    wrapper = await mountView()
    api.getAiKnowledgeSourcesApi.mockClear()
    sources.floto_file = [{ id: 1, name: 'f' }]
    await state().loadCollectionData('floto_file')
    expect(api.getAiKnowledgeSourcesApi).toHaveBeenCalledTimes(1)
    expect(state().files).toEqual([{ id: 1, name: 'f' }])
    await state().loadCollectionData('kb')
    expect(api.getAiKnowledgeSourcesApi).toHaveBeenLastCalledWith('7', 'kb')
  })

  describe('websiteSections and transformedFiles', () => {
    it('builds a section per website with schedule and status', async () => {
      sources.website = [site(1)]
      api.getAiKnowledgeScheduleApi.mockResolvedValue({ id: 1, flotoSchedule: { freq: 'd' } })
      wrapper = await mountView()
      const [sec] = state().websiteSections
      expect(sec).toMatchObject({
        key: 'website_1',
        hasActions: true,
        schedule: 'Daily',
        statusLabel: 'Completed',
        componentProps: { showActions: false, hideStatus: true },
      })
      expect(sec.componentProps.pages).toHaveLength(2)
    })

    it('prefers the socket status and swaps pages for live crawl urls while running', async () => {
      sources.website = [site(1)]
      wrapper = await mountView()
      mocks.ragStateMap.value = {
        1: { crawledData: { status: 'CRAWLING' }, pages: ['http://live/1'] },
      }
      const [sec] = state().websiteSections
      expect(sec.statusLabel).toBe('Crawling')
      expect(sec.componentProps.pages).toEqual([
        { url: 'http://live/1', lastAiKnowledgeProcessingStatus: 'Crawling', lastSync: 'just_now' },
      ])
    })

    it.each([
      ['unknown socket status falls back to stored status', 'weird', 'Completed'],
      ['completed socket status is not running so pages stay', 'completed', 'Completed'],
    ])('%s', async (_n, status, label) => {
      sources.website = [site(1)]
      wrapper = await mountView()
      mocks.ragStateMap.value = { 1: { crawledData: { status }, pages: ['x'] } }
      const [sec] = state().websiteSections
      expect(sec.statusLabel).toBe(label)
      expect(sec.componentProps.pages).toHaveLength(2)
    })

    it('keeps stored pages when running with an empty live list', async () => {
      sources.website = [site(1)]
      wrapper = await mountView()
      mocks.ragStateMap.value = { 1: { crawledData: { status: 'embedding' }, pages: [] } }
      expect(state().websiteSections[0].componentProps.pages).toHaveLength(2)
    })

    it('transformedFiles uses realName then name and overlays socket status', async () => {
      sources.floto_file = [
        { id: 1, realName: 'real.pdf', name: 'n.pdf', lastAiKnowledgeProcessingStatus: 'Ready' },
        { id: 2, name: 'only.pdf', lastAiKnowledgeProcessingStatus: 'Ready' },
      ]
      wrapper = await mountView()
      mocks.ragStateMap.value = { 2: { crawledData: { status: 'completed' } } }
      const [a, b] = state().transformedFiles
      expect(a).toMatchObject({ url: 'real.pdf', lastAiKnowledgeProcessingStatus: 'Ready' })
      expect(b).toMatchObject({
        url: 'only.pdf',
        lastAiKnowledgeProcessingStatus: 'Completed',
        lastSync: 'DATE',
      })
    })
  })

  describe('opening dialogs', () => {
    it('go back uses router history', async () => {
      wrapper = await mountView()
      state().goBack()
      expect(mocks.back).toHaveBeenCalled()
    })

    it('add website resets selection and opens at step 1', async () => {
      wrapper = await mountView()
      state().handlePreviewCrawling({ id: 3, subtitle: 'u' })
      state().handleAddWebsite()
      expect(state()).toMatchObject({
        selectedWebsiteId: null,
        selectedWebsiteUrl: '',
        modalInitialStep: 1,
        showWebsiteModal: true,
      })
    })

    it('preview crawling defaults hideStatistics to false', async () => {
      wrapper = await mountView()
      state().handlePreviewCrawling({ id: 3, subtitle: 'u' })
      expect(state().hideStatisticsModal).toBe(false)
      expect(state().modalInitialStep).toBe(2)
    })

    it('staged website is prepended, listened to and expanded', async () => {
      wrapper = await mountView()
      state().handleWebsiteStaged({ id: 9, name: 'nm', url: 'http://raw' })
      expect(state().websites[0]).toMatchObject({
        key: 'website_9',
        label: 'nm',
        subtitle: 'http://raw',
        isStaged: true,
      })
      expect(mocks.startListening).toHaveBeenCalledWith(9)
      expect(state().activeAccordionKey).toBe('website_9')
    })

    it('finishing the website wizard reloads websites and expands the new one', async () => {
      wrapper = await mountView()
      api.getAiKnowledgeSourcesApi.mockClear()
      state().handleWebsiteAdded({ sourceId: 4 })
      expect(api.getAiKnowledgeSourcesApi).toHaveBeenCalledWith('7', 'website')
      expect(state().activeAccordionKey).toBe('website_4')
    })

    it('edit page falls back to the selected website id', async () => {
      wrapper = await mountView()
      state().handlePreviewCrawling({ id: 8, subtitle: 'u' })
      state().handleEditWebsitePage({ url: 'p' })
      expect(state().selectedPageForPreview).toEqual({ url: 'p', id: 8 })
    })
  })

  describe('files added', () => {
    it('listens only to the newly uploaded files that have ids and expands files', async () => {
      wrapper = await mountView()
      sources.floto_file = [{ id: 1 }, { id: 2 }, {}]
      await state().handleFilesAdded([{}, {}])
      expect(mocks.startListening).toHaveBeenCalledTimes(1)
      expect(mocks.startListening).toHaveBeenCalledWith(2)
      expect(state().activeAccordionKey).toBe('files')
    })
  })

  describe('delete flows', () => {
    it('confirm delete removes the source, reloads websites and closes the modal', async () => {
      wrapper = await mountView()
      state().handleDeleteSource({ id: 12 })
      await state().confirmDeleteSource()
      expect(api.deleteAiKnowledgeApi).toHaveBeenCalledWith(12, true)
      expect(state().showDeleteModal).toBe(false)
      expect(state().isDeleting).toBe(false)
    })

    it('keeps the modal open and clears processing when delete fails', async () => {
      wrapper = await mountView()
      api.deleteAiKnowledgeApi.mockRejectedValueOnce(new Error('x'))
      state().handleDeleteSource({ id: 12 })
      await state().confirmDeleteSource()
      expect(state().showDeleteModal).toBe(true)
      expect(state().isDeleting).toBe(false)
    })

    it('does nothing without a selected source', async () => {
      wrapper = await mountView()
      await state().confirmDeleteSource()
      expect(api.deleteAiKnowledgeApi).not.toHaveBeenCalled()
    })

    it('deleting a file bulk-deletes by id and reloads files', async () => {
      wrapper = await mountView()
      api.getAiKnowledgeSourcesApi.mockClear()
      await state().handleDeleteFile({ id: 3 })
      expect(api.bulkDeleteAiKnowledgeApi).toHaveBeenCalledWith([3], true)
      expect(api.getAiKnowledgeSourcesApi).toHaveBeenCalledWith('7', 'floto_file')
    })

    it('does not reload files if file delete fails', async () => {
      wrapper = await mountView()
      api.bulkDeleteAiKnowledgeApi.mockRejectedValueOnce(new Error('x'))
      api.getAiKnowledgeSourcesApi.mockClear()
      await state().handleDeleteFile({ id: 3 })
      expect(api.getAiKnowledgeSourcesApi).not.toHaveBeenCalled()
    })

    it('removes an article from the kb source that holds it', async () => {
      wrapper = await mountView()
      sources.kb = [
        { id: 1, aiKnowledgeSourceConfig: { kbIds: [5] } },
        { id: 2, aiKnowledgeSourceConfig: { kbIds: [60] } },
        { id: 3 },
      ]
      await state().handleDeleteArticle({ id: 60 })
      expect(api.removeKbArticlesFromAiKnowledgeApi).toHaveBeenCalledWith(2, [60])
    })

    it('does nothing when no kb source holds the article', async () => {
      wrapper = await mountView()
      sources.kb = [{ id: 3 }]
      await state().handleDeleteArticle({ id: 60 })
      expect(api.removeKbArticlesFromAiKnowledgeApi).not.toHaveBeenCalled()
    })

    it('logs when looking up the article source fails', async () => {
      wrapper = await mountView()
      api.getAiKnowledgeSourcesApi.mockRejectedValueOnce(new Error('x'))
      await state().handleDeleteArticle({ id: 60 })
      expect(console.error).toHaveBeenCalled()
    })
  })

  describe('sync and retry', () => {
    it.each([
      ['handleSyncNow', 'recrawlAiKnowledgeApi'],
      ['handleRetry', 'retryAiKnowledgeApi'],
    ])('%s seeds crawl state when none exists, then calls the API', async (fn, apiFn) => {
      wrapper = await mountView()
      await state()[fn]({ id: 21 })
      expect(mocks.startListening).toHaveBeenCalledWith(21)
      expect(mocks.ragStateMap.value[21]).toEqual({
        isCrawling: true,
        crawlingFinished: false,
        pages: [],
        crawledData: {},
      })
      expect(api[apiFn]).toHaveBeenCalledWith(21)
    })

    it.each(['handleSyncNow', 'handleRetry'])('%s flips existing state to crawling', async (fn) => {
      wrapper = await mountView()
      mocks.ragStateMap.value = { 21: { isCrawling: false, crawlingFinished: true } }
      await state()[fn]({ id: 21 })
      expect(mocks.ragStateMap.value[21]).toMatchObject({
        isCrawling: true,
        crawlingFinished: false,
      })
    })

    it.each([
      ['handleSyncNow', 'recrawlAiKnowledgeApi'],
      ['handleRetry', 'retryAiKnowledgeApi'],
    ])('%s reverts the optimistic flag when the API fails', async (fn, apiFn) => {
      wrapper = await mountView()
      api[apiFn].mockRejectedValueOnce(new Error('x'))
      await state()[fn]({ id: 21 })
      expect(mocks.ragStateMap.value[21].isCrawling).toBe(false)
    })

    it.each(['handleSyncNow', 'handleRetry'])(
      '%s tolerates startListening failing before state exists',
      async (fn) => {
        wrapper = await mountView()
        mocks.startListening.mockRejectedValueOnce(new Error('x'))
        await state()[fn]({ id: 21 })
        expect(mocks.ragStateMap.value[21]).toBeUndefined()
      }
    )
  })

  describe('schedule', () => {
    it('opens the modal with the transformed existing schedule', async () => {
      wrapper = await mountView()
      api.getAiKnowledgeScheduleApi.mockResolvedValue({ id: 7, flotoSchedule: { freq: 'w' } })
      await state().handleScheduler({ id: 100 })
      expect(state().scheduleData).toEqual({ freq: 'w', id: 7 })
      expect(state().showSchedulerModal).toBe(true)
    })

    it.each([
      ['missing', () => Promise.resolve({ id: 1 })],
      ['failing', () => Promise.reject(new Error('x'))],
    ])('opens with empty data when the schedule is %s', async (_n, impl) => {
      wrapper = await mountView()
      api.getAiKnowledgeScheduleApi.mockImplementation(impl)
      await state().handleScheduler({ id: 100 })
      expect(state().scheduleData).toEqual({})
      expect(state().showSchedulerModal).toBe(true)
    })

    it('saving closes the scheduler modal', async () => {
      wrapper = await mountView()
      state().showSchedulerModal = true
      await state().handleScheduleSave({})
      expect(state().showSchedulerModal).toBe(false)
    })

    it('refresh ignores a missing id without calling the API', async () => {
      wrapper = await mountView()
      api.getAiKnowledgeScheduleApi.mockClear()
      await state().refreshWebsiteSchedule(null)
      expect(api.getAiKnowledgeScheduleApi).not.toHaveBeenCalled()
    })

    it('refresh updates the matching website schedule or clears it', async () => {
      sources.website = [site(1)]
      wrapper = await mountView()
      api.getAiKnowledgeScheduleApi.mockResolvedValueOnce({ id: 4, flotoSchedule: { freq: 'm' } })
      await state().refreshWebsiteSchedule(1)
      expect(state().websites[0].schedule).toEqual({ freq: 'm', id: 4 })
      api.getAiKnowledgeScheduleApi.mockResolvedValueOnce(null)
      await state().refreshWebsiteSchedule(1)
      expect(state().websites[0].schedule).toBeNull()
    })

    it('refresh leaves websites untouched for an unknown id or API error', async () => {
      sources.website = [site(1)]
      wrapper = await mountView()
      api.getAiKnowledgeScheduleApi.mockResolvedValueOnce({ id: 4, flotoSchedule: { freq: 'm' } })
      await state().refreshWebsiteSchedule(999)
      expect(state().websites[0].schedule).toBeNull()
      api.getAiKnowledgeScheduleApi.mockRejectedValueOnce(new Error('x'))
      await state().refreshWebsiteSchedule(1)
      expect(console.error).toHaveBeenCalled()
    })
  })

  it('wires child refresh events to reloading the matching source list', async () => {
    sources.kb = [{ id: 1, aiKnowledgeSourceConfig: { kbIds: [5] } }]
    searchKnowledgeApi.mockResolvedValue({ items: [{ id: 5 }] })
    wrapper = await mountView()
    api.getAiKnowledgeSourcesApi.mockClear()
    wrapper.findComponent({ name: 'AddArticleDrawer' }).vm.$emit('refresh')
    await flushPromises()
    expect(api.getAiKnowledgeSourcesApi).toHaveBeenCalledWith('7', 'kb')
    api.getAiKnowledgeSourcesApi.mockClear()
    wrapper.findComponent({ name: 'AddFileModal' }).vm.$emit('refresh')
    await flushPromises()
    expect(api.getAiKnowledgeSourcesApi).toHaveBeenCalledWith('7', 'floto_file')
  })
})
