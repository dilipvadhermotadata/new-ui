import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import FlotoDaytimePicker from '../_base-daytime-picker.vue'

const MInputGroupStub = {
  name: 'MInputGroup',
  template: '<div class="stub-MInputGroup"><slot /></div>',
  props: ['compact'],
}

const MInputNumberStub = {
  name: 'MInputNumber',
  template: '<div class="stub-MInputNumber" />',
  props: ['value', 'disabled', 'precision', 'min', 'max', 'placeholder'],
  emits: ['update:value'],
}

const MSelectStub = {
  name: 'MSelect',
  template: '<div class="stub-MSelect" />',
  props: ['value', 'placeholder', 'options', 'asInput', 'disabled', 'dropdownMatchSelectWidth', 'allowClear'],
  emits: ['update:value', 'change'],
}

const mountComponent = (opts = {}) =>
  shallowMount(FlotoDaytimePicker, {
    ...opts,
    props: {
      ...(opts.props || {}),
    },
    global: {
      ...opts.global,
      stubs: {
        MInputGroup: MInputGroupStub,
        MInputNumber: MInputNumberStub,
        MSelect: MSelectStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoDaytimePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoForm', () => {
    const wrapper = mountComponent()
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('computes maxValue as 720 for hours (default type)', () => {
    const wrapper = mountComponent()
    const inputNumber = wrapper.findComponent({ name: 'MInputNumber' })
    // default currentType is 'hours', maxValue = 720
    expect(inputNumber.props('max')).toBe(720)
  })

  it('computes durationOptions with all 4 options by default', () => {
    const wrapper = mountComponent()
    const select = wrapper.findComponent({ name: 'MSelect' })
    const options = select.props('options')
    expect(options).toHaveLength(4)
    const values = options.map((o) => o.value)
    expect(values).toEqual(['minutes', 'hours', 'days', 'months'])
  })

  it('filters durationOptions by allowedUnits', () => {
    const wrapper = mountComponent({
      props: { allowedUnits: ['hours', 'days'] },
    })
    const select = wrapper.findComponent({ name: 'MSelect' })
    const options = select.props('options')
    expect(options).toHaveLength(2)
    const values = options.map((o) => o.value)
    expect(values).toEqual(['hours', 'days'])
  })

  it('emits change on update', async () => {
    const wrapper = mountComponent({ props: { modelValue: 3600000 } })
    await flushPromises()
    // The watcher on textValue triggers update which emits change
    const changeEvents = wrapper.emitted('change')
    expect(changeEvents).toBeTruthy()
  })

  it('emits update:modelValue on update', async () => {
    const wrapper = mountComponent({ props: { modelValue: 3600000 } })
    await flushPromises()
    const events = wrapper.emitted('update:modelValue')
    expect(events).toBeTruthy()
  })

  it('passes disabled prop to MInputNumber', () => {
    const wrapper = mountComponent({ props: { disabled: true } })
    const inputNumber = wrapper.findComponent({ name: 'MInputNumber' })
    expect(inputNumber.props('disabled')).toBe(true)
  })
})
