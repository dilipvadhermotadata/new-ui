import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/business-hours/business-hours-api', () => ({
  getBusinessHoursApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import { getBusinessHoursApi } from '@/modules/business-hours/business-hours-api'
import FlotoBusinessHourPicker from '../_base-business-hours-picker.vue'

const FlotoDropdownPickerStub = {
  name: 'FlotoDropdownPicker',
  template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
  props: ['options', 'modelValue', 'asInput', 'searchable'],
  emits: ['change', 'update:modelValue'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoBusinessHourPicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        FlotoDropdownPicker: FlotoDropdownPickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoBusinessHourPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getBusinessHoursApi.mockResolvedValue({ items: [] })
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('asInput')).toBe(true)
    expect(picker.props('searchable')).toBe(true)
  })

  it('calls getBusinessHoursApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(getBusinessHoursApi).toHaveBeenCalledTimes(1)
  })

  it('filters only enabled business hours', async () => {
    getBusinessHoursApi.mockResolvedValue({
      items: [
        { id: 1, name: 'BH 1', enabled: true },
        { id: 2, name: 'BH 2', enabled: false },
        { id: 3, name: 'BH 3', enabled: true },
      ],
    })
    const wrapper = mountComponent()
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options).toHaveLength(2)
  })

  it('maps items to {label, key} format', async () => {
    getBusinessHoursApi.mockResolvedValue({
      items: [{ id: 10, name: 'Working Hours', enabled: true }],
    })
    const wrapper = mountComponent()
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options[0]).toEqual({ label: 'Working Hours', key: 10 })
  })

  it('emits change event', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('change', 5)
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([5])
  })

  it('emits update:modelValue event', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', 10)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([10])
  })

  it('passes modelValue to FlotoDropdownPicker', () => {
    const wrapper = mountComponent({ props: { modelValue: 3 } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBe(3)
  })
})
