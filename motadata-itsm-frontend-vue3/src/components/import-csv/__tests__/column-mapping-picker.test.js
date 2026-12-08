import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ColumnMappingPicker from '../column-mapping-picker.vue'

const columnOptions = [
  { value: 'name', text: 'Name' },
  { value: 'email', text: 'Email' },
  { value: 'phone', text: 'Phone' },
]

const mountComp = (props = {}) =>
  mount(ColumnMappingPicker, {
    props: {
      columnName: 'First Name',
      columnOptions,
      ...props,
    },
  })

describe('ColumnMappingPicker', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('internalValue getter returns modelValue', () => {
    const wrapper = mountComp({ modelValue: 'name' })
    const state = wrapper.vm.$.setupState
    expect(state.internalValue).toBe('name')
  })

  it('internalValue getter returns undefined when no modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.internalValue).toBeUndefined()
  })

  it('internalValue setter emits update:modelValue', async () => {
    const wrapper = mountComp({ modelValue: 'name' })
    const state = wrapper.vm.$.setupState
    state.internalValue = 'email'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('email')
  })

  it('internalValue setter emits change', async () => {
    const wrapper = mountComp({ modelValue: 'name' })
    const state = wrapper.vm.$.setupState
    state.internalValue = 'phone'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toBe('phone')
  })
})
