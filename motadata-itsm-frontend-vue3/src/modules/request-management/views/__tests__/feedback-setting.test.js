import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockApiGet, mockApiPatch } = vi.hoisted(() => ({
  mockApiGet: vi.fn(),
  mockApiPatch: vi.fn(),
}))

vi.mock('@api', () => ({
  default: {
    get: mockApiGet,
    patch: mockApiPatch,
  },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))

import FeedbackSetting from '../feedback-setting.vue'

const makeFeedbackResponse = (overrides = {}) => ({
  id: 1,
  sendOnResolved: false,
  sendOnClosed: false,
  sendManually: false,
  allowOnlyOneFeedback: false,
  ...overrides,
})

describe('views/feedback-setting.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockApiGet.mockResolvedValue(makeFeedbackResponse())
    mockApiPatch.mockResolvedValue(makeFeedbackResponse())
  })

  const mountComponent = () =>
    shallowMount(FeedbackSetting, {
      global: {
        stubs: { AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' } },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches feedback settings on mount via GET /feedbacksetting', async () => {
    mountComponent()
    await flushPromises()
    expect(mockApiGet).toHaveBeenCalledWith('/feedbacksetting')
  })

  it('populates data from API response', async () => {
    mockApiGet.mockResolvedValueOnce(makeFeedbackResponse({ sendOnResolved: true }))
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.data.sendOnResolved).toBe(true)
  })

  it('sets loading to false after fetch completes', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('updateFeedbackSetting PATCHes /feedbacksetting with merged data', async () => {
    mockApiPatch.mockResolvedValueOnce(makeFeedbackResponse({ sendOnResolved: true }))
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.$.setupState.updateFeedbackSetting({ sendOnResolved: true })
    expect(mockApiPatch).toHaveBeenCalledWith(
      '/feedbacksetting',
      expect.objectContaining({ sendOnResolved: true }),
      expect.any(Object)
    )
  })

  it('updateFeedbackSetting updates data from response', async () => {
    mockApiPatch.mockResolvedValueOnce(makeFeedbackResponse({ sendOnClosed: true }))
    const wrapper = mountComponent()
    await flushPromises()
    await wrapper.vm.$.setupState.updateFeedbackSetting({ sendOnClosed: true })
    await flushPromises()
    expect(wrapper.vm.$.setupState.data.sendOnClosed).toBe(true)
  })
})
