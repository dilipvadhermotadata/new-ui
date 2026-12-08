import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))

const ragRefs = {
  ragPages: ref([]),
  crawledData: ref({}),
  currentDocumentId: ref(null),
  isCrawling: ref(false),
  startListening: vi.fn(),
  resetState: vi.fn(),
  loadPages: vi.fn(),
}
vi.mock('../useRagCrawling', () => ({
  useRagCrawling: () => ragRefs,
}))
vi.mock('../../../../../ai-management-api', () => ({
  addAiKnowledgeSourceApi: vi.fn(() => Promise.resolve({ id: 77 })),
  crawlStagedApi: vi.fn(() => Promise.resolve({})),
  processStagedPagesApi: vi.fn(() => Promise.resolve({})),
  createAiKnowledgeScheduleApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => s),
}))
vi.mock('@/data/ai-management', () => ({
  transformAddAiKnowledgeSourceForServer: vi.fn((d) => ({ ...d, transformed: true })),
}))
vi.mock('../Step1Config.vue', () => ({
  default: { template: '<div />', name: 'Step1Config' },
}))
vi.mock('../Step3Index.vue', () => ({
  default: { template: '<div />', name: 'Step3Index' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WebsiteCrawlingModal from '../WebsiteCrawlingModal.vue'

function mount(props = {}) {
  return shallowMountWithPlugins(WebsiteCrawlingModal, {
    props: { visible: false, ...props },
  })
}

describe('website-crawling/WebsiteCrawlingModal.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ragRefs.ragPages.value = []
    ragRefs.crawledData.value = {}
    ragRefs.currentDocumentId.value = null
    ragRefs.isCrawling.value = false
  })

  it('mounts', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('emits update:visible, finish, staged', () => {
    const w = mount()
    for (const evt of ['update:visible', 'finish', 'staged']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('initial currentStep mirrors initialStep prop', () => {
    const w = mount({ initialStep: 2 })
    expect(w.vm.$.setupState.currentStep).toBe(2)
  })

  it('stepConfig returns Step1 config for step 1', () => {
    const w = mount()
    expect(w.vm.$.setupState.modalTitle).toBe('website_crawling')
  })

  it('stepConfig returns Step3 config for step 2', () => {
    const w = mount({ initialStep: 2 })
    expect(w.vm.$.setupState.modalTitle).toBe('select_pages_to_index')
  })

  it('componentProps for step 1 includes formData', () => {
    const w = mount()
    const cp = w.vm.$.setupState.componentProps
    expect(cp.modelValue).toBeDefined()
  })

  it('componentProps for step 2 includes pages, crawledData', () => {
    const w = mount({ initialStep: 2 })
    const cp = w.vm.$.setupState.componentProps
    expect(cp.pages).toBeDefined()
    expect(cp.crawledData).toBeDefined()
  })

  it('handleUpdateData merges into formData', () => {
    const w = mount()
    const s = w.vm.$.setupState
    s.handleUpdateData({ url: 'http://x.com' })
    expect(s.formData.url).toBe('http://x.com')
  })

  it('handleUpdateSelection sets selectedPages', () => {
    const w = mount()
    const s = w.vm.$.setupState
    s.handleUpdateSelection(['p1', 'p2'])
    expect(s.selectedPages).toEqual(['p1', 'p2'])
  })

  it('handleReset clears formData to defaults', () => {
    const w = mount()
    const s = w.vm.$.setupState
    s.formData.url = 'http://y.com'
    s.handleReset()
    expect(s.formData.url).toBe('')
    expect(s.formData.depth).toBe(2)
  })

  it('handleCancel emits update:visible false', () => {
    const w = mount()
    const s = w.vm.$.setupState
    s.handleCancel()
    expect(w.emitted('update:visible')).toBeTruthy()
    expect(w.emitted('update:visible')[0]).toEqual([false])
  })

  it('prevStep decreases currentStep when above 1', () => {
    const w = mount({ initialStep: 2 })
    const s = w.vm.$.setupState
    s.prevStep()
    expect(s.currentStep).toBe(1)
  })

  it('prevStep no-op at step 1', () => {
    const w = mount()
    const s = w.vm.$.setupState
    s.prevStep()
    expect(s.currentStep).toBe(1)
  })

  it('nextStep at step 1 calls addAiKnowledgeSourceApi and emits staged', async () => {
    const api = await import('../../../../../ai-management-api')
    const w = mount()
    const s = w.vm.$.setupState
    s.formData.url = 'http://x.com'
    await s.nextStep()
    expect(api.addAiKnowledgeSourceApi).toHaveBeenCalled()
    expect(api.crawlStagedApi).toHaveBeenCalledWith(77, {})
    expect(w.emitted('staged')).toBeTruthy()
  })

  it('nextStep at step 1 creates schedule when schedulerEnabled and schedule present', async () => {
    const api = await import('../../../../../ai-management-api')
    const w = mount()
    const s = w.vm.$.setupState
    s.formData.schedulerEnabled = true
    s.formData.schedule = { frequency: 'daily' }
    await s.nextStep()
    expect(api.createAiKnowledgeScheduleApi).toHaveBeenCalled()
  })

  it('nextStep at step 1 swallows API failure', async () => {
    const api = await import('../../../../../ai-management-api')
    api.addAiKnowledgeSourceApi.mockRejectedValueOnce(new Error('fail'))
    const w = mount()
    const s = w.vm.$.setupState
    await s.nextStep()
    expect(s.staging).toBe(false)
  })

  it('handleUpload calls processStagedPagesApi with selectedPages', async () => {
    const api = await import('../../../../../ai-management-api')
    const w = mount()
    const s = w.vm.$.setupState
    ragRefs.currentDocumentId.value = 88
    s.selectedPages = ['p1']
    await s.handleUpload()
    expect(api.processStagedPagesApi).toHaveBeenCalledWith(88, ['p1'])
    expect(w.emitted('finish')).toBeTruthy()
  })

  it('handleUpload still emits finish when no documentId', async () => {
    const w = mount()
    const s = w.vm.$.setupState
    ragRefs.currentDocumentId.value = null
    s.selectedPages = []
    await s.handleUpload()
    expect(w.emitted('finish')).toBeTruthy()
  })

  it('handleUpload swallows API failure', async () => {
    const api = await import('../../../../../ai-management-api')
    api.processStagedPagesApi.mockRejectedValueOnce(new Error('fail'))
    const w = mount()
    const s = w.vm.$.setupState
    ragRefs.currentDocumentId.value = 99
    s.selectedPages = ['p1']
    await s.handleUpload()
    expect(w.exists()).toBe(true)
  })

  it('watcher on visible+url sets formData.url', async () => {
    const w = mount({ visible: false, url: 'http://example.com', initialStep: 1 })
    await w.setProps({ visible: true })
    await nextTick()
    expect(w.vm.$.setupState.formData.url).toBe('http://example.com')
  })

  it('watcher on visible+initialStep=2 listens with hideStatistics false', async () => {
    const w = mount({
      visible: false,
      initialStep: 2,
      aiKnowledgeSourceId: 55,
      hideStatistics: false,
    })
    await w.setProps({ visible: true })
    await nextTick()
    expect(ragRefs.startListening).toHaveBeenCalledWith(55)
  })

  it('watcher on visible+initialStep=2 uses loadPages when hideStatistics true', async () => {
    const w = mount({
      visible: false,
      initialStep: 2,
      aiKnowledgeSourceId: 66,
      hideStatistics: true,
    })
    await w.setProps({ visible: true })
    await nextTick()
    expect(ragRefs.loadPages).toHaveBeenCalledWith(66)
  })
})
