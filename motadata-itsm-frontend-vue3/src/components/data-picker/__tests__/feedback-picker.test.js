import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@state/form', () => ({
  useFormStore: () => ({
    feedbackFields: () => [
      {
        canDelete: false,
        ratingScales: [
          { description: 'Bad', scaleNumber: 1 },
          { description: 'Average', scaleNumber: 2 },
          { description: 'Good', scaleNumber: 3 },
        ],
      },
      { canDelete: true, ratingScales: [] },
    ],
  }),
}))

import FeedbackPicker from '@components/data-picker/feedback-picker.vue'

describe('FeedbackPicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const wrap = (props = {}) =>
    mount(FeedbackPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('computes options from system feedback field rating scales', () => {
    const options = wrap().vm.$.setupState.options
    expect(options).toHaveLength(3)
    expect(options[0]).toEqual({ text: 'Bad', key: 1 })
    expect(options[2]).toEqual({ text: 'Good', key: 3 })
  })

  it('finds system field where canDelete is false', () => {
    const w = wrap()
    const systemField = w.vm.$.setupState.systemAsCustonField
    expect(systemField.canDelete).toBe(false)
  })

  it('has unassignedValue as 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })
})
