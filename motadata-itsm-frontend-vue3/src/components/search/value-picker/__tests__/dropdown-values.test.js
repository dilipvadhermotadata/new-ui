import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import DropdownValues from '../dropdown-values.vue'

describe('DropdownValues', () => {
  const defaultProps = {
    options: [
      { key: 'open', text: 'Open' },
      { key: 'closed', text: 'Closed' },
      { key: 'single', text: 'Single', singleValueSelection: true },
    ],
  }

  it('renders without errors', () => {
    const wrapper = mount(DropdownValues, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults singleValueSelection to false', () => {
    const wrapper = mount(DropdownValues, { props: defaultProps })
    expect(wrapper.props('singleValueSelection')).toBe(false)
  })

  it('filters out singleValueSelection options in multi mode', () => {
    const wrapper = mount(DropdownValues, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.optionsComputed.length).toBe(2)
  })

  it('only shows singleValueSelection options in single mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, singleValueSelection: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.optionsComputed.length).toBe(1)
    expect(state.optionsComputed[0].key).toBe('single')
  })

  it('uses MCheckbox in multi mode', () => {
    const wrapper = mount(DropdownValues, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.selectionComponent).toBe('MCheckbox')
  })

  it('uses MRadio in single mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, singleValueSelection: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectionComponent).toBe('MRadio')
  })

  it('isItemChecked works for multi mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, modelValue: ['open'] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isItemChecked('open')).toBe(true)
    expect(state.isItemChecked('closed')).toBe(false)
  })

  it('isItemChecked works for single mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, modelValue: 'open', singleValueSelection: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isItemChecked('open')).toBe(true)
    expect(state.isItemChecked('closed')).toBe(false)
  })

  it('toggleItem adds item in multi mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, modelValue: [] },
    })
    const state = wrapper.vm.$.setupState
    state.toggleItem('open')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([['open']])
    expect(wrapper.emitted('change')[0]).toEqual([['open']])
  })

  it('toggleItem removes item in multi mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, modelValue: ['open', 'closed'] },
    })
    const state = wrapper.vm.$.setupState
    state.toggleItem('open')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([['closed']])
  })

  it('toggleItem sets value in single mode', () => {
    const wrapper = mount(DropdownValues, {
      props: { ...defaultProps, singleValueSelection: true },
    })
    const state = wrapper.vm.$.setupState
    state.toggleItem('single')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['single'])
    expect(wrapper.emitted('change')[0]).toEqual(['single'])
  })
})
