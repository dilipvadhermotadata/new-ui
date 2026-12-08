import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// base-value-input.test.js mounts 130 of the inputType branches. These six are
// the ones it never reaches.

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@data/operator', () => ({ currentDateSupportedOperators: ['between', 'not_between'] }))
vi.mock('@constants', () => ({ default: {} }))

import ValueInput from '../_base-value-input.vue'

// The global Floto stubs declare no props, so bindings would land in attrs and
// `options` would arrive as a stringified array. Local stubs give real objects.
const declare = (name, props) => ({ name, props, template: `<div class="${name}" />` })
const stubs = {
  FlotoDropdownPicker: declare('FlotoDropdownPicker', ['modelValue', 'options']),
  FlotoModuleSelector: declare('FlotoModuleSelector', ['modelValue', 'availableModules']),
  FlotoTransitionModelPicker: declare('FlotoTransitionModelPicker', [
    'modelValue',
    'serviceCatalogId',
  ]),
  FlotoEstimatedTimePicker: declare('FlotoEstimatedTimePicker', [
    'modelValue',
    'timeUnit',
    'allowedUnits',
  ]),
}

const factory = (props = {}, attrs = {}) =>
  shallowMount(ValueInput, { props: { options: [], ...props }, attrs, global: { stubs } })

const optionsOf = (w, name) => w.findComponent({ name }).props('options')

describe('FlotoValueInput — status dropdowns', () => {
  it('offers the three digital-signature approval states', () => {
    const w = factory({ inputType: 'digitalSignatureApprovalStatus' })
    expect(optionsOf(w, 'FlotoDropdownPicker').map((o) => o.key)).toEqual([
      'in_progress',
      'completed',
      'not_requested',
    ])
  })

  it('labels the digital-signature states from translation keys', () => {
    const w = factory({ inputType: 'digitalSignatureApprovalStatus' })
    expect(optionsOf(w, 'FlotoDropdownPicker').map((o) => o.text)).toEqual([
      'in_progress',
      'completed',
      'not_requested',
    ])
  })

  it('offers only the two installation states', () => {
    const w = factory({ inputType: 'installationStatus' })
    expect(optionsOf(w, 'FlotoDropdownPicker').map((o) => o.key)).toEqual(['in_progress', 'failed'])
  })

  it('offers the two salvage value types', () => {
    const w = factory({ inputType: 'salvageValueType' })
    expect(optionsOf(w, 'FlotoDropdownPicker').map((o) => o.key)).toEqual([
      'fixed_amount',
      'percent_amount',
    ])
  })

  it.each(['digitalSignatureApprovalStatus', 'installationStatus', 'salvageValueType'])(
    'emits the selection for %s',
    async (inputType) => {
      const w = factory({ inputType })
      await w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'failed')
      expect(w.emitted('update:modelValue')[0]).toEqual(['failed'])
      expect(w.emitted('change')[0]).toEqual(['failed'])
    }
  )
})

describe('FlotoValueInput — approval module selector', () => {
  it('renders the module selector as a dropdown', () => {
    const w = factory({ inputType: 'approvalModuleSelector' })
    expect(w.findComponent({ name: 'FlotoModuleSelector' }).exists()).toBe(true)
  })

  it('offers the keys of the options it was given', () => {
    const w = factory({
      inputType: 'approvalModuleSelector',
      options: [
        { key: 'request', text: 'Request' },
        { key: 'change', text: 'Change' },
      ],
    })
    expect(w.findComponent({ name: 'FlotoModuleSelector' }).props('availableModules')).toEqual([
      'request',
      'change',
    ])
  })

  it('offers nothing when given no options', () => {
    const w = factory({ inputType: 'approvalModuleSelector' })
    expect(w.findComponent({ name: 'FlotoModuleSelector' }).props('availableModules')).toEqual([])
  })

  it('emits the chosen module', async () => {
    const w = factory({ inputType: 'approvalModuleSelector', options: [{ key: 'request' }] })
    await w.findComponent({ name: 'FlotoModuleSelector' }).vm.$emit('update:modelValue', 'request')
    expect(w.emitted('update:modelValue')[0]).toEqual(['request'])
  })
})

describe('FlotoValueInput — transition model', () => {
  it.each(['transitionModel', 'transition_model'])('renders the picker for %s', (inputType) => {
    expect(
      factory({ inputType }).findComponent({ name: 'FlotoTransitionModelPicker' }).exists()
    ).toBe(true)
  })

  it('scopes the picker to the parent service catalog', () => {
    const w = factory({ inputType: 'transition_model' }, { 'parent-id': 12 })
    expect(w.findComponent({ name: 'FlotoTransitionModelPicker' }).props('serviceCatalogId')).toBe(
      12
    )
  })

  it('leaves the scope unset when no parent is given', () => {
    const w = factory({ inputType: 'transition_model' })
    expect(
      w.findComponent({ name: 'FlotoTransitionModelPicker' }).props('serviceCatalogId')
    ).toBeUndefined()
  })

  it('emits the chosen transition model', async () => {
    const w = factory({ inputType: 'transition_model' })
    await w.findComponent({ name: 'FlotoTransitionModelPicker' }).vm.$emit('update:modelValue', 4)
    expect(w.emitted('update:modelValue')[0]).toEqual([4])
  })
})

describe('FlotoValueInput — notify before hours', () => {
  it('renders an estimated-time picker', () => {
    const w = factory({
      inputType: 'notifyBeforeHours',
      modelValue: { value: 2, timeUnit: 'hours' },
    })
    expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).exists()).toBe(true)
  })

  it('allows only hour, minute and day units', () => {
    const w = factory({
      inputType: 'notifyBeforeHours',
      modelValue: { value: 2, timeUnit: 'hours' },
    })
    expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).props('allowedUnits')).toEqual([
      'hours',
      'minutes',
      'days',
    ])
  })

  it('binds the numeric part of the value', () => {
    const w = factory({
      inputType: 'notifyBeforeHours',
      modelValue: { value: 2, timeUnit: 'hours' },
    })
    expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).props('modelValue')).toBe(2)
  })

  // estimatedTime normally renders a different control; this flag routes it to
  // the same unit-aware picker as notifyBeforeHours
  it('routes estimatedTime here when the unit flag is set', () => {
    const w = factory(
      { inputType: 'estimatedTime', modelValue: { value: 1, timeUnit: 'days' } },
      { 'show-estimated-time-with-unit': true }
    )
    expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).props('allowedUnits')).toEqual([
      'hours',
      'minutes',
      'days',
    ])
  })
})
