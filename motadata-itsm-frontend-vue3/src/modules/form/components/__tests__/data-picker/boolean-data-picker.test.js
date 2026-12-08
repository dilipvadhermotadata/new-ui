import { vi, describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import BooleanDataPicker from '../../data-picker/boolean-data-picker.vue'

const stubs = {
  MButton: {
    template: '<button v-bind="$attrs" @click="$emit(\'click\')"><slot /></button>',
    props: ['outline', 'variant', 'disabled', 'name'],
    emits: ['click'],
  },
  MIcon: true,
}

const field = { name: 'testField', tLabel: 'True', fLabel: 'False' }

describe('BooleanDataPicker', () => {
  it('renders without errors', () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: undefined },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue with true when first button is clicked', async () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: undefined },
      global: { stubs },
    })
    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([true])
  })

  it('emits update:modelValue with false when second button is clicked', async () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: undefined },
      global: { stubs },
    })
    const buttons = wrapper.findAll('button')
    await buttons[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })

  it('emits change event when value changes', async () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: undefined },
      global: { stubs },
    })
    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('click')
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([true])
  })

  it('renders two buttons', () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: true },
      global: { stubs },
    })
    expect(wrapper.findAll('button').length).toBe(2)
  })

  it('accepts disabled prop', () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: false, disabled: true },
      global: { stubs },
    })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('handleClick sets formValue correctly', async () => {
    const wrapper = mount(BooleanDataPicker, {
      props: { field, modelValue: undefined },
      global: { stubs },
    })
    wrapper.vm.$.setupState.handleClick(true)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([true])
  })
})
