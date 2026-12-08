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
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))
vi.mock('lodash/sortBy', () => ({
  default: (arr) => arr,
}))

import UtilityGoto from '../../brain-properties/utility-goto.vue'

const availableBrains = [
  { id: 1, name: 'Start' },
  { id: 2, name: 'End' },
  { id: 3, name: 'Current' },
]

const mountComponent = (canvasCtx = {}) =>
  shallowMount(UtilityGoto, {
    props: { modelValue: { nextStepId: 1 } },
    global: {
      provide: { canvasContext: canvasCtx },
    },
  })

describe('UtilityGotoBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('emits submit', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('gotoOptions excludes currentActiveBrain', () => {
    const wrapper = mountComponent({
      availableBrains,
      currentActiveBrain: { id: 3 },
    })
    const options = wrapper.vm.$.setupState.gotoOptions
    expect(options.find((o) => o.key === 3)).toBeUndefined()
    expect(options).toHaveLength(2)
  })

  it('gotoOptions returns empty when no canvasContext', () => {
    const wrapper = mountComponent(undefined)
    expect(wrapper.vm.$.setupState.gotoOptions).toEqual([])
  })
})
