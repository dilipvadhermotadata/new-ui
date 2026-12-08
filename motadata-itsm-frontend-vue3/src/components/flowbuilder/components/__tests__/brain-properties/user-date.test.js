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
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))
vi.mock('../../../helpers/option-map', () => ({
  dateInputTypeOptions: () => [{ key: 'date', text: 'Date' }],
}))

import UserDate from '../../brain-properties/user-date.vue'

describe('UserDateBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UserDate, {
      props: { modelValue: { dateInputType: 'date' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits submit when handleSubmit is called', () => {
    const wrapper = shallowMount(UserDate, {
      props: { modelValue: { dateInputType: 'date' } },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('dateInputTypeOptionsList is populated', () => {
    const wrapper = shallowMount(UserDate, {
      props: { modelValue: { dateInputType: 'date' } },
    })
    expect(wrapper.vm.$.setupState.dateInputTypeOptionsList.length).toBeGreaterThan(0)
  })
})
