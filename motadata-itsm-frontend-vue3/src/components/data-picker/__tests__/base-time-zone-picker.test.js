import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockFetchTimezone = vi.fn()

vi.mock('@/state/timezone', () => ({
  useTimezoneComputed: vi.fn(() => ({
    timezoneOptions: {
      value: [
        { key: 'UTC', text: 'UTC' },
        { key: 'EST', text: 'Eastern Standard Time' },
        { key: 'PST', text: 'Pacific Standard Time' },
      ],
    },
  })),
  useTimezoneMethods: vi.fn(() => ({
    fetchTimezone: mockFetchTimezone,
  })),
}))

import TimeZonePicker from '../_base-time-zone-picker.vue'

describe('FlotoTimeZonePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(TimeZonePicker, {
      props,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: ['modelValue', 'multiple', 'options', 'placeholder', 'bordered'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('modelValue')).toBeUndefined()
    expect(wrapper.props('multiple')).toBe(false)
    expect(wrapper.props('usePicker')).toBe(false)
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('onlyText')).toBe(false)
    expect(wrapper.props('bordered')).toBe(true)
  })

  it('renders FlotoDropdownPicker when not disabled and not onlyText', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('renders text span when disabled', () => {
    const wrapper = factory({ disabled: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(false)
    expect(wrapper.find('span.text-ellipsis').exists()).toBe(true)
  })

  it('renders text span when onlyText', () => {
    const wrapper = factory({ onlyText: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(false)
    expect(wrapper.find('span.text-ellipsis').exists()).toBe(true)
  })

  it('renders picker when disabled but usePicker is true', () => {
    const wrapper = factory({ disabled: true, usePicker: true })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('shows selected timezone text when disabled', () => {
    const wrapper = factory({ disabled: true, modelValue: 'UTC' })
    const span = wrapper.find('span.text-ellipsis')
    expect(span.text()).toBe('UTC')
  })

  it('handleChange emits update:modelValue and change events', async () => {
    const wrapper = factory()
    wrapper.vm.handleChange('EST')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual(['EST'])
  })

  it('handleChange emits undefined when value is empty', async () => {
    const wrapper = factory()
    wrapper.vm.handleChange(undefined)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([undefined])
    expect(wrapper.emitted('change')[0]).toEqual([undefined])
  })

  it('passes timezoneOptions to FlotoDropdownPicker on mount', () => {
    const wrapper = factory()
    // The component uses useTimezoneComputed (not useTimezoneMethods),
    // so it accesses timezoneOptions reactively without calling fetchTimezone
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
    // The options prop receives the timezoneOptions ref from useTimezoneComputed
    const options = picker.props('options')
    const optionsList = options?.value ?? options
    expect(optionsList).toEqual([
      { key: 'UTC', text: 'UTC' },
      { key: 'EST', text: 'Eastern Standard Time' },
      { key: 'PST', text: 'Pacific Standard Time' },
    ])
  })

  it('selectedItem computed returns matching timezone', () => {
    const wrapper = factory({ modelValue: 'EST' })
    expect(wrapper.vm.selectedItem).toEqual({
      key: 'EST',
      text: 'Eastern Standard Time',
    })
  })

  it('selectedItem computed returns empty object when no modelValue', () => {
    const wrapper = factory()
    expect(wrapper.vm.selectedItem).toEqual({})
  })
})
