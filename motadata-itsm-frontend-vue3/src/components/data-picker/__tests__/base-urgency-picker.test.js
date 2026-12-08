import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const mockUrgencyOptions = ref([
  { key: 1, text: 'Low', default: true },
  { key: 2, text: 'Medium' },
  { key: 3, text: 'High' },
])

const mockInitUrgencies = vi.fn()

vi.mock('@/state/urgency', () => ({
  useUrgencyComputed: vi.fn(() => ({
    urgencyOptions: mockUrgencyOptions,
  })),
  useUrgencyMethods: vi.fn(() => ({
    initUrgencies: mockInitUrgencies,
  })),
}))

import BaseUrgencyPicker from '../_base-urgency-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'multiple', 'mandatory', 'modelValue'],
  emits: ['update:model-value'],
}

const mountComponent = (opts = {}) =>
  shallowMount(BaseUrgencyPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoUrgencyPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockUrgencyOptions.value = [
      { key: 1, text: 'Low', default: true },
      { key: 2, text: 'Medium' },
      { key: 3, text: 'High' },
    ]
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('passes options from store to FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toHaveLength(3)
    expect(picker.props('options')[0].text).toBe('Low')
  })

  it('handleUpdate emits update:model-value', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:model-value', 2)
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([2])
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
      props: { mandatory: true, modelValue: 2 },
    })
    expect(wrapper.emitted('update:model-value')).toBeFalsy()
  })

  it('falls back to first option when no default is marked', () => {
    mockUrgencyOptions.value = [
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

  it('handles empty options gracefully', () => {
    mockUrgencyOptions.value = []
    const wrapper = mountComponent({
      props: { mandatory: true },
    })
    expect(wrapper.emitted('update:model-value')).toBeFalsy()
  })

  it('self-heals: warms the urgency bucket on mount when options are empty (cold load)', () => {
    mockUrgencyOptions.value = []
    mountComponent()
    expect(mockInitUrgencies).toHaveBeenCalledTimes(1)
  })

  it('self-heals: does not warm the bucket when options are already loaded', () => {
    mountComponent()
    expect(mockInitUrgencies).not.toHaveBeenCalled()
  })
})
