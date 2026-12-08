import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../brain-properties/forms/brain-form.vue', () => ({
  default: {
    name: 'BrainForm',
    template: '<div class="stub-BrainForm"><slot :available-keywords="{}" /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))

vi.mock('../../../brain-properties/placehoder-input.vue', () => ({
  default: {
    name: 'PlaceholderInput',
    template: '<div class="stub-PlaceholderInput" />',
    props: ['modelValue', 'availableKeywords', 'label', 'rules', 'useRichText'],
  },
}))

vi.mock('../../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))

import UserPropertiesForm from '../../../brain-properties/forms/user-properties-form.vue'

const mountComponent = (props = {}) =>
  shallowMount(UserPropertiesForm, {
    props: {
      modelValue: {
        promptMessage: 'Ask',
        confirmationMessage: 'Confirm',
        retryCount: 0,
        errorMessage: '',
      },
      chatFlowData: { id: 1 },
      ...props,
    },
  })

describe('UserPropertiesForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('renders BrainForm child', () => {
    expect(mountComponent().findComponent({ name: 'BrainForm' }).exists()).toBe(true)
  })

  it('passes modelValue to BrainForm', () => {
    const modelValue = { promptMessage: 'hi', confirmationMessage: '', retryCount: 0 }
    const wrapper = mountComponent({ modelValue })
    expect(wrapper.findComponent({ name: 'BrainForm' }).props('modelValue')).toEqual(modelValue)
  })

  it('emits submit when BrainForm emits submit', async () => {
    const wrapper = mountComponent()
    await wrapper.findComponent({ name: 'BrainForm' }).vm.$emit('submit')
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('emits cancel when BrainForm emits cancel', async () => {
    const wrapper = mountComponent()
    await wrapper.findComponent({ name: 'BrainForm' }).vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('passes inProgress flag through', () => {
    const wrapper = mountComponent({ inProgress: true })
    expect(wrapper.findComponent({ name: 'BrainForm' }).props('inProgress')).toBe(true)
  })
})
