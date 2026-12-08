import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockPriorityOptions = ref([
  { key: 1, text: 'Low', default: true },
  { key: 2, text: 'Medium' },
  { key: 3, text: 'High' },
  { key: 4, text: 'Urgent' },
])

const mockInitPriorities = vi.fn()

vi.mock('@/state/priority', () => ({
  usePriorityComputed: vi.fn(() => ({
    priorityOptions: mockPriorityOptions,
  })),
  usePriorityMethods: vi.fn(() => ({
    initPriorities: mockInitPriorities,
  })),
}))

import BasePriorityPicker from '../_base-priority-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'multiple', 'mandatory'],
  emits: ['update:model-value'],
}

const mountComponent = (opts = {}) =>
  shallowMount(BasePriorityPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoPriorityPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockPriorityOptions.value = [
      { key: 1, text: 'Low', default: true },
      { key: 2, text: 'Medium' },
      { key: 3, text: 'High' },
      { key: 4, text: 'Urgent' },
    ]
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes options from store to FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toHaveLength(4)
    expect(picker.props('options')[0].text).toBe('Low')
  })

  it('handleUpdate emits update:model-value', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:model-value', 3)
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([3])
  })

  it('sets default value on mount when mandatory and no modelValue', () => {
    const wrapper = mountComponent({
      props: { mandatory: true },
    })
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([1])
    expect(wrapper.emitted('set-default-value')).toBeTruthy()
    expect(wrapper.emitted('set-default-value')[0]).toEqual([1])
  })

  it('does not set default value when not mandatory', () => {
    const wrapper = mountComponent({
      props: { mandatory: false },
    })
    expect(wrapper.emitted('update:model-value')).toBeFalsy()
  })

  it('does not set default value when modelValue is already provided', () => {
    const wrapper = mountComponent({
      props: { mandatory: true, modelValue: 4 },
    })
    expect(wrapper.emitted('update:model-value')).toBeFalsy()
  })

  it('falls back to first option when no default is marked', () => {
    mockPriorityOptions.value = [
      { key: 10, text: 'Custom' },
      { key: 20, text: 'Other' },
    ]
    const wrapper = mountComponent({
      props: { mandatory: true },
    })
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([10])
  })

  it('passes multiple prop to FlotoDropdownPicker', () => {
    const wrapper = mountComponent({
      props: { multiple: true },
    })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('multiple')).toBe(true)
  })

  it('passes through slots to FlotoDropdownPicker', () => {
    const wrapper = mountComponent({
      slots: { default: '<span class="custom-slot">Custom</span>' },
    })
    expect(wrapper.find('.custom-slot').exists()).toBe(true)
  })

  it('handles empty options gracefully', () => {
    mockPriorityOptions.value = []
    const wrapper = mountComponent({
      props: { mandatory: true },
    })
    expect(wrapper.emitted('update:model-value')).toBeFalsy()
  })

  it('handles null priorityOptions gracefully', () => {
    mockPriorityOptions.value = null
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toEqual([])
  })

  it('self-heals: warms the priority bucket on mount when options are empty (cold load)', () => {
    mockPriorityOptions.value = []
    mountComponent()
    expect(mockInitPriorities).toHaveBeenCalledTimes(1)
  })

  it('self-heals: does not warm the bucket when options are already loaded', () => {
    mockPriorityOptions.value = [{ key: 1, text: 'Low' }]
    mountComponent()
    expect(mockInitPriorities).not.toHaveBeenCalled()
  })
})
