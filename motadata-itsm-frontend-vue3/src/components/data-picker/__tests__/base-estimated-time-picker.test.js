import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import EstimatedTimePicker from '../_base-estimated-time-picker.vue'

describe('FlotoEstimatedTimePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(EstimatedTimePicker, {
      props,
      global: {
        stubs: {
          FlotoForm: {
            name: 'FlotoForm',
            template:
              '<form class="stub-FlotoForm" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" :submit="() => $emit(\'submit\')" /></form>',
          },
          MInputGroup: {
            name: 'MInputGroup',
            template: '<div class="stub-MInputGroup"><slot /></div>',
          },
          MInputNumber: {
            name: 'MInputNumber',
            template: '<input class="stub-MInputNumber" />',
            props: ['value', 'min', 'max', 'disabled', 'precision', 'autoFocus', 'placeholder'],
          },
          MSelect: {
            name: 'MSelect',
            template: '<div class="stub-MSelect" />',
            props: [
              'value',
              'options',
              'placeholder',
              'asInput',
              'disabled',
              'dropdownMatchSelectWidth',
              'allowClear',
            ],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows trigger (non-input) by default since asInput is false', () => {
    const wrapper = factory()
    // asInput defaults to false, so the trigger slot is shown (no FlotoForm)
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(false)
  })

  it('shows FlotoForm when asInput is true', () => {
    const wrapper = factory({ asInput: true })
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('shows FlotoForm when trigger is clicked and not disabled', async () => {
    const wrapper = factory()
    // Click trigger div to show input
    const trigger = wrapper.find('.cursor-pointer')
    expect(trigger.exists()).toBe(true)
    await trigger.trigger('click')
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(true)
  })

  it('does not show FlotoForm when trigger is clicked and disabled', async () => {
    const wrapper = factory({ disabled: true })
    const trigger = wrapper.find('.cursor-pointer')
    if (trigger.exists()) {
      await trigger.trigger('click')
    }
    const form = wrapper.findComponent({ name: 'FlotoForm' })
    expect(form.exists()).toBe(false)
  })

  it('emits update:modelValue when modelValue is below min', async () => {
    // onMounted: if formatedValue(modelValue) < min, emits update:modelValue with min
    const wrapper = factory({ asInput: true, modelValue: 0, min: 5 })
    await flushPromises()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual([5])
  })

  it('emits change when modelValue is below min', async () => {
    const wrapper = factory({ asInput: true, modelValue: 0, min: 5 })
    await flushPromises()
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual([5])
  })

  it('computes durationOptions based on allowedUnits', () => {
    const wrapper = factory({ asInput: true, allowedUnits: ['minutes', 'hours'] })
    const select = wrapper.findComponent({ name: 'MSelect' })
    expect(select.exists()).toBe(true)
    const options = select.props('options')
    expect(options).toHaveLength(2)
    expect(options.map((o) => o.value)).toEqual(['minutes', 'hours'])
  })

  // A unit outside the hardcoded base list only renders when it is in BOTH props — this is the
  // combination the Data Archiving forms pass to offer Years.
  it('renders an additional unit only when allowedUnits also lists it', () => {
    const yearsUnit = [{ text: 'years', value: 'years', key: 'years' }]

    const withYears = factory({
      asInput: true,
      timeUnit: 'months',
      allowedUnits: ['years', 'months', 'days'],
      additionalUnits: yearsUnit,
    })
    expect(
      withYears
        .findComponent({ name: 'MSelect' })
        .props('options')
        .map((o) => o.value)
    ).toEqual(['days', 'months', 'years'])

    const withoutYears = factory({
      asInput: true,
      timeUnit: 'months',
      allowedUnits: ['months', 'days'],
      additionalUnits: yearsUnit,
    })
    expect(
      withoutYears
        .findComponent({ name: 'MSelect' })
        .props('options')
        .map((o) => o.value)
    ).toEqual(['days', 'months'])
  })
})
