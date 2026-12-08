import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

const { mockGetChatFlowApi } = vi.hoisted(() => ({
  mockGetChatFlowApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Flow A' },
      { id: 2, name: 'Flow B' },
    ],
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '5' } }),
}))
vi.mock('../../brain-properties/forms/utility-properties-form.vue', () => ({
  default: {
    name: 'UtilityPropertyForm',
    template: '<div><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getChatFlowApi: mockGetChatFlowApi,
}))

import UtilityChatFlow from '../../brain-properties/utility-chat-flow.vue'

describe('UtilityChatFlowBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UtilityChatFlow, {
      props: { modelValue: { chatFlowId: 1 } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getChatFlowApi on mount and populates flowOptions', async () => {
    const wrapper = shallowMount(UtilityChatFlow, {
      props: { modelValue: { chatFlowId: 1 } },
    })
    await flushPromises()
    expect(mockGetChatFlowApi).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.flowOptions).toHaveLength(2)
    expect(wrapper.vm.$.setupState.flowOptions[0].text).toBe('Flow A')
  })

  it('excludes current flow from options via excludedIds', async () => {
    shallowMount(UtilityChatFlow, {
      props: { modelValue: { chatFlowId: 1 } },
    })
    await flushPromises()
    expect(mockGetChatFlowApi).toHaveBeenCalledWith(expect.objectContaining({ excludedIds: [5] }))
  })

  it('emits submit', () => {
    const wrapper = shallowMount(UtilityChatFlow, {
      props: { modelValue: {} },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })
})
