import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../brain-properties/forms/user-properties-form.vue', () => ({
  default: {
    name: 'UserPropertiesForm',
    template: '<div><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('../../brain-properties/user-static-choice-set-input.vue', () => ({
  default: {
    name: 'UserStaticChoiceSetInput',
    template: '<div />',
    props: ['modelValue'],
    emits: ['update:modelValue'],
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

import UserStaticChoice from '../../brain-properties/user-static-choice.vue'

describe('UserStaticChoiceBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UserStaticChoice, {
      props: { modelValue: { options: [] } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits submit', () => {
    const wrapper = shallowMount(UserStaticChoice, {
      props: { modelValue: { options: [] } },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })
})
