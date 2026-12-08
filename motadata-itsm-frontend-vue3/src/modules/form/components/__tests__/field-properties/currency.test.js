/**
 * Test type: Component
 * Covers: field-properties/currency.vue — currency selection and the optional
 * Minimum/Maximum Value bounds (ACF_001 §2.4).
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: {
    name: 'CurrencyPicker',
    props: {
      modelValue: {},
      showAllCurrencyOptions: Boolean,
      asInput: Boolean,
      searchable: Boolean,
      allowClear: { type: Boolean, default: true },
    },
    template: '<div class="currency-picker" />',
  },
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: {
      name: 'GenericForm',
      template:
        '<div><slot /><span class="permission-block" /><slot name="additional-content" /></div>',
    },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import CurrencyProperties from '../../field-properties/currency.vue'

const modelValue = {
  type: 'currency',
  inputType: 'currency',
  title: 'Estimated Cost',
  defaultValue: null,
  currencyId: 3,
  minAmount: null,
  maxAmount: null,
  attributes: { systemManagedField: false },
}

const defaultProps = { modelValue, inProgress: false, moduleName: 'request' }

const mount = (overrides = {}) =>
  shallowMount(CurrencyProperties, {
    props: { ...defaultProps, modelValue: { ...modelValue, ...overrides } },
  })

describe('CurrencyFieldProperties', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('offers a currency picker', () => {
    expect(mount().findComponent({ name: 'CurrencyPicker' }).exists()).toBe(true)
  })

  it('lists every currency in a searchable dropdown picker', () => {
    const picker = mount().findComponent({ name: 'CurrencyPicker' })
    expect(picker.props('showAllCurrencyOptions')).toBe(true)
    expect(picker.props('asInput')).toBe(true)
    expect(picker.props('searchable')).toBe(true)
  })

  // Currency is a number field with a currency attached, so both bounds and the default
  // go through the same rules the number field's panel uses.
  it('rejects a non-numeric bound', () => {
    expect(mount().vm.$.setupState.minAmountValidationRules).toEqual({
      number_negative_value: true,
    })
  })

  it('requires the maximum to be at least the configured minimum', () => {
    expect(
      mount({ minAmount: 25, maxAmount: 10 }).vm.$.setupState.maxAmountValidationRules
    ).toEqual({ number_negative_value: true, min_value: 25 })
  })

  it('leaves the maximum unconstrained once it clears the minimum', () => {
    expect(
      mount({ minAmount: 25, maxAmount: 500 }).vm.$.setupState.maxAmountValidationRules
    ).toEqual({ number_negative_value: true })
  })

  it('range-checks the default value against both configured bounds', () => {
    expect(
      mount({ minAmount: 25, maxAmount: 500 }).vm.$.setupState.defaultValueValidationRules
    ).toEqual({ max_value: 500, min_value: 25, nonzero: true })
  })

  it('treats an empty bound as unconfigured rather than as zero', () => {
    expect(
      mount({ minAmount: '', maxAmount: undefined }).vm.$.setupState.defaultValueValidationRules
    ).toEqual({ max_value: true, min_value: true, nonzero: false })
  })

  describe('allow decimal', () => {
    const checkbox = (wrapper) => wrapper.findComponent({ name: 'MCheckbox' })

    it('offers the same decimal toggle the number field has', () => {
      expect(checkbox(mount()).exists()).toBe(true)
    })

    it('is off until the admin ticks it, so the amount stays whole', () => {
      expect(mount().vm.$.setupState.allowDecimal).toBe(false)
    })

    it('reads the attribute as a boolean or as the string the server sends', () => {
      expect(
        mount({ attributes: { systemManagedField: false, allowDecimal: true } }).vm.$.setupState
          .allowDecimal
      ).toBe(true)
      expect(
        mount({ attributes: { systemManagedField: false, allowDecimal: 'true' } }).vm.$.setupState
          .allowDecimal
      ).toBe(true)
    })

    // Changing it on a saved field would reinterpret every amount already stored.
    it('locks once the field has been saved', () => {
      expect(mount({ id: 9 }).vm.$.setupState.isUpdateMode).toBe(true)
      expect(mount().vm.$.setupState.isUpdateMode).toBe(false)
    })
  })
})
