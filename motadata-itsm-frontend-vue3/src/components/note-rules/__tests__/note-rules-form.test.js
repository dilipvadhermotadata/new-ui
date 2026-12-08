import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'placeholder', 'maxHeight', 'affixedToolbar'],
    template: '<div class="rich-editor" />',
  },
}))

import NoteRulesForm from '../note-rules-form.vue'

describe('NoteRulesForm (note-rules-form.vue)', () => {
  const mountComp = (props = {}) =>
    mount(NoteRulesForm, {
      props: {
        modelValue: { notes: '', noteAttachments: [] },
        ...props,
      },
      global: {
        stubs: {
          FlotoFormItem: { template: '<div><slot /></div>' },
          FlotoAttachment: { template: '<div />' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name NoteRuleForm', () => {
    expect(NoteRulesForm.name).toBe('NoteRuleForm')
  })

  it('data computed getter returns modelValue', () => {
    const wrapper = mountComp({ modelValue: { notes: 'hello', noteAttachments: [] } })
    const state = wrapper.vm.$.setupState
    expect(state.data).toMatchObject({ notes: 'hello' })
  })

  it('data computed setter emits update:modelValue', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data = { notes: 'new note', noteAttachments: [] }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ notes: 'new note' })
  })

  it('defaults modelValue to empty object', () => {
    const modelValueProp = NoteRulesForm.props.modelValue
    expect(modelValueProp.default()).toEqual({})
  })

  it('defaults noteIsOptional to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('noteIsOptional')).toBe(false)
  })

  it('accepts noteIsOptional prop', () => {
    const wrapper = mountComp({ noteIsOptional: true })
    expect(wrapper.props('noteIsOptional')).toBe(true)
  })

  it('emits update:modelValue event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data = { notes: 'test', noteAttachments: [{ id: 1 }] }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('reflects new modelValue when prop changes', async () => {
    const wrapper = mountComp({ modelValue: { notes: 'initial' } })
    await wrapper.setProps({ modelValue: { notes: 'updated' } })
    const state = wrapper.vm.$.setupState
    expect(state.data.notes).toBe('updated')
  })
})
