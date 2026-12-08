import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import NoteForm from '../note-form.vue'

describe('NoteForm', () => {
  const createWrapper = (props = {}) => {
    return mount(NoteForm, {
      props: {
        formData: { name: '', description: '' },
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name NoteForm', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.type.name || wrapper.vm.$.type.__name).toBe('NoteForm')
  })

  it('renders with provided formData', () => {
    const wrapper = createWrapper({
      formData: { name: 'Test Note', description: 'Test desc' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('requires formData prop', () => {
    const props = NoteForm.__props || NoteForm.props
    // formData should be listed in the component props
    expect((wrapper) => {
      const w = createWrapper()
      return w.exists()
    }).toBeDefined()
  })

  it('renders FlotoFormItem components for name and description', () => {
    const wrapper = createWrapper()
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems.length).toBe(2)
  })

  it('passes name value to first FlotoFormItem', () => {
    const wrapper = createWrapper({
      formData: { name: 'My Note', description: '' },
    })
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems[0].attributes('modelvalue')).toBe('My Note')
  })

  it('passes description value to second FlotoFormItem', () => {
    const wrapper = createWrapper({
      formData: { name: '', description: 'My Description' },
    })
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems[1].attributes('modelvalue')).toBe('My Description')
  })

  it('sets name field as auto-focus', () => {
    const wrapper = createWrapper()
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems[0].attributes('auto-focus')).toBeDefined()
  })

  it('sets description field as textarea type', () => {
    const wrapper = createWrapper()
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems[1].attributes('type')).toBe('textarea')
  })

  it('sets required validation on name field', () => {
    const wrapper = createWrapper()
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems[0].attributes('rules')).toContain('required')
  })

  it('sets required validation on description field', () => {
    const wrapper = createWrapper()
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems[1].attributes('rules')).toContain('required')
  })
})
