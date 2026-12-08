/**
 * Test type: Component
 * Covers: currency.vue — the amount + fixed-currency input group, the read-only
 * formatted display and the range rule wiring (ACF_001 §2.4).
 */
import { vi, describe, it, expect, beforeEach } from 'vitest'

const fetchCurrency = vi.fn()
const fetchAllCurrency = vi.fn()

vi.mock('@composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: vi.fn((amount, currencyId, mode) => `${amount}|${currencyId}|${mode}`),
  }),
}))

vi.mock('@/state/currency/helpers', () => ({
  useCurrencyMethods: () => ({ fetchCurrency, fetchAllCurrency }),
}))

const mockField = {
  id: 31,
  title: 'Estimated Cost',
  inputType: 'currency',
  type: 'currency',
  attributes: { allowDecimal: true },
  required: false,
  currencyId: 3,
  minAmount: null,
  maxAmount: null,
}

vi.mock('../../../composables/useFormField', async () => {
  const { ref, computed } = await import('vue')
  const model = ref(null)
  return {
    __model: model,
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn((props) => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => props.field || mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => props.mode || 'consumer'),
      currentValue: computed({
        get: () => model.value,
        set: (v) => {
          model.value = v
        },
      }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      disabled: { type: Boolean, default: false },
      modelValue: { default: undefined },
      value: { default: undefined },
      sectionId: { type: String, default: undefined },
      applyFormRules: { default: false },
      fieldRulesState: { default: () => ({}) },
      readOnly: { type: Boolean, default: false },
      useDefaultValue: { type: Boolean, default: false },
      hideAction: { type: Boolean, default: false },
      visibleContactNo: { default: () => ({}) },
    },
  }
})

import { shallowMount } from '@vue/test-utils'
import { __model } from '../../../composables/useFormField'
import CurrencyField from '../../fields/currency.vue'

const defaultProps = { field: mockField, mode: 'consumer' }

const setupState = (wrapper) => wrapper.vm.$.setupState
const unwrap = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v)

describe('CurrencyField', () => {
  beforeEach(() => {
    __model.value = null
    fetchCurrency.mockClear()
  })

  it('renders without errors', () => {
    expect(shallowMount(CurrencyField, { props: defaultProps }).exists()).toBe(true)
  })

  it('renders in disabled and builder modes', () => {
    expect(
      shallowMount(CurrencyField, { props: { ...defaultProps, disabled: true } }).exists()
    ).toBe(true)
    expect(
      shallowMount(CurrencyField, { props: { ...defaultProps, mode: 'builder' } }).exists()
    ).toBe(true)
  })

  it('loads both currency lists on mount, so a non-enabled currency still resolves its code', () => {
    shallowMount(CurrencyField, { props: defaultProps })
    expect(fetchCurrency).toHaveBeenCalled()
    expect(fetchAllCurrency).toHaveBeenCalled()
  })

  it("pins the picker to the field's configured currency", () => {
    const wrapper = shallowMount(CurrencyField, { props: defaultProps })
    const picker = wrapper.findComponent({ name: 'CurrencyPicker' })
    expect(picker.exists()).toBe(true)
    // One-way: the user picks an amount, never a currency — that is a form-builder setting.
    expect(picker.props('modelValue')).toBe(3)
    expect(picker.props('disabled')).toBe(true)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    // The addon shares the row with the amount, so it shows `USD`, not `USD - US Dollar`.
    expect(picker.props('codeOnly')).toBe(true)
    // Full catalogue + read-only would otherwise route to the popover picker, which cannot
    // sit inside the input group beside the amount.
    expect(picker.props('asSelect')).toBe(true)
  })

  it('renders a placeholder for an empty amount rather than formatting it as zero', () => {
    const wrapper = shallowMount(CurrencyField, { props: defaultProps })
    expect(unwrap(setupState(wrapper).formattedValue)).toBe('---')

    __model.value = ''
    expect(unwrap(setupState(wrapper).formattedValue)).toBe('---')
  })

  it('formats an entered amount, including a genuine zero', () => {
    const wrapper = shallowMount(CurrencyField, { props: defaultProps })
    __model.value = 1234.56
    expect(unwrap(setupState(wrapper).formattedValue)).toBe('1234.56|3|code')

    __model.value = 0
    expect(unwrap(setupState(wrapper).formattedValue)).toBe('0|3|code')
  })

  // Currency validates through the number field's own rules — it is a number field with a
  // currency attached, so the bounds land on min_value/max_value like any other amount.
  it('passes the configured bounds to the shared numeric rules', () => {
    const wrapper = shallowMount(CurrencyField, {
      props: { ...defaultProps, field: { ...mockField, minAmount: 25, maxAmount: 500 } },
    })
    expect(unwrap(setupState(wrapper).validationsRules)).toEqual({
      required: false,
      nonzero: false,
      min_value: 25,
      max_value: 500,
    })
  })

  it('falls back to the platform limits when no bound is configured', () => {
    const wrapper = shallowMount(CurrencyField, { props: defaultProps })
    expect(unwrap(setupState(wrapper).validationsRules)).toEqual({
      required: false,
      nonzero: false,
      min_value: -2100000000,
      max_value: 2100000000,
    })
  })

  describe('allow decimal', () => {
    const amountInput = (wrapper) => wrapper.find('.stub-MInputNumber')

    it('asks for two decimal places when the admin allowed decimals', () => {
      const wrapper = shallowMount(CurrencyField, { props: defaultProps })
      expect(unwrap(setupState(wrapper).allowDecimal)).toBe(true)
      expect(amountInput(wrapper).attributes('precision')).toBe('2')
      expect(amountInput(wrapper).attributes('step')).toBe('0.01')
    })

    // Unticked, a currency field behaves like a whole-number one: no fraction is shown.
    it('shows no fraction when decimals are off', () => {
      const wrapper = shallowMount(CurrencyField, {
        props: { ...defaultProps, field: { ...mockField, attributes: { allowDecimal: false } } },
      })
      expect(unwrap(setupState(wrapper).allowDecimal)).toBe(false)
      expect(amountInput(wrapper).attributes('precision')).toBe('0')
      expect(amountInput(wrapper).attributes('step')).toBe('1')
    })
  })

  it('mirrors the required flag', () => {
    const wrapper = shallowMount(CurrencyField, {
      props: { ...defaultProps, field: { ...mockField, required: true } },
    })
    expect(unwrap(setupState(wrapper).validationsRules).required).toBe(true)
  })
})
