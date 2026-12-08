import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock child component
vi.mock('../../form-components/column-selection-list.vue', () => ({
  default: {
    name: 'ColumnSelectionList',
    template: '<div class="stub-ColumnSelectionList"><slot /></div>',
    props: ['modelValue', 'columns', 'disabled'],
    emits: ['update:modelValue'],
  },
}))

import NumberFunctionSelection from '../../form-components/number-function-selection.vue'

describe('NumberFunctionSelection', () => {
  const defaultAvailableValues = [
    { key: 'sum', text: 'Sum' },
    { key: 'avg', text: 'Average' },
    { key: 'count', text: 'Count' },
    { key: 'min', text: 'Minimum' },
    { key: 'max', text: 'Maximum' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}) {
    return shallowMount(NumberFunctionSelection, {
      props: {
        availableValues: defaultAvailableValues,
        ...props,
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders summary_type heading', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('summary_type')
  })

  it('renders ColumnSelectionList component', () => {
    const wrapper = mountComponent()
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.exists()).toBe(true)
  })

  it('passes availableValues as columns to ColumnSelectionList', () => {
    const wrapper = mountComponent()
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.props('columns')).toEqual(defaultAvailableValues)
  })

  it('passes disabled prop to ColumnSelectionList', () => {
    const wrapper = mountComponent({ disabled: true })
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.props('disabled')).toBe(true)
  })

  it('defaults disabled to false', () => {
    const wrapper = mountComponent()
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.props('disabled')).toBe(false)
  })

  it('uses modelValue for selectedValues when provided', () => {
    const wrapper = mountComponent({
      modelValue: ['sum', 'avg'],
    })
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.props('modelValue')).toEqual(['sum', 'avg'])
  })

  it('defaults selectedValues to empty array when modelValue is undefined', () => {
    const wrapper = mountComponent({ modelValue: undefined })
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.props('modelValue')).toEqual([])
  })

  it('emits update:model-value when selection changes', async () => {
    const wrapper = mountComponent({ modelValue: ['sum'] })
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    await selectionList.vm.$emit('update:modelValue', ['sum', 'avg'])
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0][0]).toEqual(['sum', 'avg'])
  })

  it('renders before-content slot', () => {
    const wrapper = shallowMount(NumberFunctionSelection, {
      props: {
        availableValues: defaultAvailableValues,
      },
      slots: {
        'before-content': '<span class="custom-slot">Before Content</span>',
      },
    })
    expect(wrapper.find('.custom-slot').exists()).toBe(true)
    expect(wrapper.text()).toContain('Before Content')
  })

  it('renders with empty availableValues', () => {
    const wrapper = mountComponent({ availableValues: [] })
    const selectionList = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(selectionList.props('columns')).toEqual([])
  })
})
