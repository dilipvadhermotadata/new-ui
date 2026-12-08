import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import PlainTextNoteRulesForm from '../plain-text-note-rules-form.vue'

describe('PlainTextNoteRulesForm (plain-text-note-rules-form.vue)', () => {
  const mountComp = (props = {}) =>
    mount(PlainTextNoteRulesForm, {
      props: {
        modelValue: { noteName: '', noteDescription: '' },
        ...props,
      },
      global: {
        stubs: {
          FlotoFormItem: { template: '<div><slot /></div>' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name PlainTextNoteRuleForm', () => {
    expect(PlainTextNoteRulesForm.name).toBe('PlainTextNoteRuleForm')
  })

  it('data computed getter returns modelValue', () => {
    const wrapper = mountComp({ modelValue: { noteName: 'Test', noteDescription: 'Desc' } })
    const state = wrapper.vm.$.setupState
    expect(state.data).toMatchObject({ noteName: 'Test', noteDescription: 'Desc' })
  })

  it('data computed setter emits update:modelValue', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data = { noteName: 'New Name', noteDescription: 'New Desc' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      noteName: 'New Name',
      noteDescription: 'New Desc',
    })
  })

  it('defaults modelValue to empty object', () => {
    const modelValueProp = PlainTextNoteRulesForm.props.modelValue
    expect(modelValueProp.default()).toEqual({})
  })

  it('reflects new modelValue when prop changes', async () => {
    const wrapper = mountComp({ modelValue: { noteName: 'initial' } })
    await wrapper.setProps({ modelValue: { noteName: 'updated' } })
    const state = wrapper.vm.$.setupState
    expect(state.data.noteName).toBe('updated')
  })

  it('emits update:modelValue when data is set', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.data = { noteName: 'x' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('accepts modelValue with extra fields', () => {
    const wrapper = mountComp({ modelValue: { noteName: 'a', noteDescription: 'b', extra: 'c' } })
    const state = wrapper.vm.$.setupState
    expect(state.data.extra).toBe('c')
  })
})
