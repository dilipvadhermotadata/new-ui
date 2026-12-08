import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const mockFeedbackFields = vi.fn(() => [
  { id: 'field_1', paramName: 'rating', isSystemField: true },
  { id: 'field_2', paramName: 'comment', isSystemField: true },
  { id: 'field_3', paramName: 'category', isSystemField: false },
])

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    feedbackFields: mockFeedbackFields,
  }),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'disabled', 'formFields', 'avoidDefaultValue'],
    template: '<div class="form-consumer" />',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'disabled'],
    template: '<div class="rich-editor" />',
  },
}))

import Feedback from '../feedback.vue'

const mountComp = (props = {}) =>
  mount(Feedback, {
    props: {
      feedback: {
        text: 'Great service!',
        fieldValueDetails: { field_1: 5, field_2: 'Good', field_3: false },
      },
      ...props,
    },
  })

describe('Feedback', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('fields filters to fields that have values in fieldValueDetails', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // field_1 has value 5, field_2 has value 'Good', field_3 has value false (kept)
    expect(state.fields).toHaveLength(3)
  })

  it('fields excludes fields with undefined values', () => {
    const wrapper = mountComp({
      feedback: {
        text: 'OK',
        fieldValueDetails: { field_1: 4 }, // field_2 and field_3 not present
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.fields).toHaveLength(1)
    expect(state.fields[0].id).toBe('field_1')
  })

  it('fields includes fields with false value', () => {
    const wrapper = mountComp({
      feedback: {
        text: 'OK',
        fieldValueDetails: { field_3: false },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.fields.some((f) => f.id === 'field_3')).toBe(true)
  })

  it('fields is empty when fieldValueDetails is empty', () => {
    const wrapper = mountComp({
      feedback: { text: 'Nothing', fieldValueDetails: {} },
    })
    const state = wrapper.vm.$.setupState
    expect(state.fields).toHaveLength(0)
  })

  it('calls feedbackFields on setup', () => {
    mountComp()
    expect(mockFeedbackFields).toHaveBeenCalled()
  })
})
