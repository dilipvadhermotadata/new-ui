import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../../brain-properties/forms/brain-form.vue', () => ({
  default: {
    name: 'BrainForm',
    template: '<div class="stub-BrainForm"><slot :available-keywords="{}" /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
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

import UtilityPropertiesForm from '../../../brain-properties/forms/utility-properties-form.vue'

const mountComponent = (props = {}) =>
  shallowMount(UtilityPropertiesForm, {
    props: {
      modelValue: { name: 'util' },
      chatFlowData: { id: 1 },
      ...props,
    },
  })

describe('UtilityPropertiesForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('renders BrainForm child', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'BrainForm' }).exists()).toBe(true)
  })

  it('passes modelValue to BrainForm', () => {
    const modelValue = { name: 'UtilNode' }
    const wrapper = mountComponent({ modelValue })
    expect(wrapper.findComponent({ name: 'BrainForm' }).props('modelValue')).toEqual(modelValue)
  })

  it('passes inProgress to BrainForm', () => {
    const wrapper = mountComponent({ inProgress: true })
    expect(wrapper.findComponent({ name: 'BrainForm' }).props('inProgress')).toBe(true)
  })

  it('passes chatFlowData to BrainForm', () => {
    const wrapper = mountComponent({ chatFlowData: { id: 99 } })
    expect(wrapper.findComponent({ name: 'BrainForm' }).props('chatFlowData')).toEqual({ id: 99 })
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
})
