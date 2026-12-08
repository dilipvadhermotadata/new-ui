import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: vi.fn((key) => key),
    tc: vi.fn((key) => key),
  })),
}))

vi.mock('@/state/status', () => ({
  useStatusComputed: vi.fn(() => ({})),
}))

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/filters/duration', () => ({
  default: vi.fn((value) => `${value}ms`),
}))

import FlotoDueDatePicker from '../_base-due-date-picker.vue'

const FlotoDatePickerStub = {
  name: 'FlotoDatePicker',
  template: '<div class="stub-FlotoDatePicker" />',
  props: ['modelValue', 'showTime', 'endOfDay'],
  emits: ['change', 'blur'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoDueDatePicker, {
    ...opts,
    props: {
      modelValue: 0,
      moduleName: 'request',
      ...(opts.props || {}),
    },
    global: {
      ...opts.global,
      mocks: {
        $t: (key) => key,
        $tc: (key) => key,
        ...(opts.global?.mocks || {}),
      },
      stubs: {
        FlotoDatePicker: FlotoDatePickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoDueDatePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows age view when isShowAge is true', () => {
    const wrapper = mountComponent({
      props: { isShowAge: true, modelValue: 1000 },
    })
    // isShowAge template branch renders MTooltip at the top level
    const tooltips = wrapper.findAllComponents({ name: 'MTooltip' })
    expect(tooltips.length).toBeGreaterThan(0)
    // Should not render compactView or full view elements
    expect(wrapper.find('.dropdown-trigger').exists()).toBe(false)
  })

  it('shows compact view when compactView is true', () => {
    const wrapper = mountComponent({
      props: { compactView: true, modelValue: 1000 },
    })
    // compactView branch does NOT render the full view details div
    expect(wrapper.find('.details').exists()).toBe(false)
    // compactView renders a span with the duration text
    expect(wrapper.html()).toContain('ms')
  })

  it('shows full view by default (neither isShowAge nor compactView)', () => {
    const wrapper = mountComponent({
      props: { modelValue: 1000 },
    })
    // Full view has the details div with flex
    expect(wrapper.find('.details').exists()).toBe(true)
  })

  it('computes isOverDue when modelValue > 0 and diff < 0', () => {
    // Use a past timestamp so diff is negative
    const pastTimestamp = Date.now() - 100000000 // well in the past
    const wrapper = mountComponent({
      props: { modelValue: pastTimestamp },
    })
    // The full view should render; check for overdue color
    // isOverDue = modelValue > 0 && diff < 0
    // The component uses dueColorVar which includes 'secondary-red' for overdue
    expect(wrapper.html()).toContain('secondary-red')
  })

  it('computes isCouterStopped when modelValue < 0', () => {
    const wrapper = mountComponent({
      props: { modelValue: -1000 },
    })
    // isCouterStopped = modelValue < 0
    // dueColorVar = 'var(--secondary-orange)' when counter stopped
    expect(wrapper.html()).toContain('secondary-orange')
  })

  it('emits update:modelValue on date change', async () => {
    const wrapper = mountComponent({ props: { modelValue: 1000 } })
    // Toggle datepicker open first
    const link = wrapper.find('a')
    if (link.exists()) {
      await link.trigger('click')
      await flushPromises()
      const datePicker = wrapper.findComponent({ name: 'FlotoDatePicker' })
      if (datePicker.exists()) {
        datePicker.vm.$emit('change', 2000)
        expect(wrapper.emitted('update:modelValue')).toBeTruthy()
        expect(wrapper.emitted('update:modelValue')[0]).toEqual([2000])
      }
    }
  })

  it('passes disabled prop (prevents toggle)', async () => {
    const wrapper = mountComponent({
      props: { modelValue: 1000, disabled: true },
    })
    const link = wrapper.find('a')
    if (link.exists()) {
      await link.trigger('click')
      await flushPromises()
      // DatePicker should NOT appear because disabled prevents toggle
      const datePicker = wrapper.findComponent({ name: 'FlotoDatePicker' })
      expect(datePicker.exists()).toBe(false)
    }
  })
})
