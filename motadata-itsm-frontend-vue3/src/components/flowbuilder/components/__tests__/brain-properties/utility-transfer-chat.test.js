import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../brain-properties/forms/utility-properties-form.vue', () => ({
  default: {
    name: 'UtilityPropertyForm',
    template: '<div><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('../../brain-properties/placehoder-input.vue', () => ({
  default: {
    name: 'PlaceholderInput',
    template: '<div />',
    props: ['modelValue', 'label', 'availableKeywords', 'rules'],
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

import UtilityTransferChat from '../../brain-properties/utility-transfer-chat.vue'

describe('UtilityTransferChatBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UtilityTransferChat, {
      props: { modelValue: { response: 'Transferring...' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits submit', () => {
    const wrapper = shallowMount(UtilityTransferChat, {
      props: { modelValue: { response: '' } },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })
})
