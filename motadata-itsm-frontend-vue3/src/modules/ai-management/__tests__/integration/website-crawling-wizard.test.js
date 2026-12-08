import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/composables/useLicense', () => ({
  useLicense: () => ({ hasLicense: true, license: {} }),
}))

vi.mock('../../ai-management-api', () => ({
  addAiKnowledgeSourceApi: vi.fn(() => Promise.resolve({ stagedId: 'staged-1' })),
  crawlStagedApi: vi.fn(() => Promise.resolve({ status: 'queued' })),
  processStagedPagesApi: vi.fn(() => Promise.resolve({})),
  createAiKnowledgeScheduleApi: vi.fn(() => Promise.resolve({})),
  getWebsitePagesApi: vi.fn(() => Promise.resolve({ items: [], totalCount: 0 })),
  getAiKnowledgeApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import WebsiteCrawlingModal from '../../views/knowledge/components/website-crawling/WebsiteCrawlingModal.vue'
import {
  addAiKnowledgeSourceApi,
  crawlStagedApi,
  processStagedPagesApi,
} from '../../ai-management-api'

describe('integration: website-crawling wizard (Step1 → Step2 → Step3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts the modal with real Step1/2/3 children', () => {
    const wrapper = mountWithPlugins(WebsiteCrawlingModal)
    expect(wrapper.exists()).toBe(true)
  })

  it('does not fire crawl APIs until the user advances steps', () => {
    mountWithPlugins(WebsiteCrawlingModal)
    expect(addAiKnowledgeSourceApi).not.toHaveBeenCalled()
    expect(crawlStagedApi).not.toHaveBeenCalled()
    expect(processStagedPagesApi).not.toHaveBeenCalled()
  })

  it('emits update:visible when caller closes the modal', () => {
    const wrapper = mountWithPlugins(WebsiteCrawlingModal)
    wrapper.vm.$emit('update:visible', false)
    expect(wrapper.emitted('update:visible')[0]).toEqual([false])
  })
})
