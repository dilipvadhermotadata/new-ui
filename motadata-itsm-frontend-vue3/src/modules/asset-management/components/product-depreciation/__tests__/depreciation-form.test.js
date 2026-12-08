import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('../../../helpers/depreciation', () => ({
  depreciationMethodOptions: () => [
    { key: 'none', value: 'none', text: 'none' },
    { key: 'straight_line', value: 'straight_line', text: 'straight_line' },
    { key: 'declining_balance', value: 'declining_balance', text: 'declining_balance' },
    {
      key: 'sum_of_the_years_digit',
      value: 'sum_of_the_years_digit',
      text: 'sum_of_the_years_digit',
    },
    {
      key: 'double_declining_balance',
      value: 'double_declining_balance',
      text: 'double_declining_balance',
    },
  ],
  depreciationTypeOptions: () => [
    { key: 'useful_life', value: 'useful_life', text: 'useful_life' },
    { key: 'percentage', value: 'percentage', text: 'percentage' },
  ],
  salvageValueTypeOptions: () => [
    { key: 'fixed_amount', value: 'fixed_amount', text: 'fixed_amount' },
    { key: 'percent_amount', value: 'percent_amount', text: 'percent_amount' },
  ],
}))

vi.mock('@/constants', () => ({
  default: { PRODUCT: 'product' },
}))

import DepreciationForm from '../depreciation-form.vue'

const baseModel = () => ({
  depreciationMethod: 'straight_line',
  depreciationType: 'useful_life',
  salvageValueType: 'fixed_amount',
  salvageAmount: 100,
  salvagePercentage: 10,
  usefulLife: 5,
  currencyId: 1,
  depreciationDerivation: 'asset_level',
  id: null,
})

describe('DepreciationForm', () => {
  it('mounts with product module', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: { modelValue: baseModel(), moduleName: 'product' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with non-product module (filters out none option)', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: { modelValue: baseModel(), moduleName: 'asset' },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.depreciationMethodOptions.map((o) => o.key)
    expect(keys).not.toContain('none')
  })

  it('product module keeps none option', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: { modelValue: baseModel(), moduleName: 'product' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.depreciationMethodOptions.some((o) => o.key === 'none')).toBe(true)
  })

  it('useFullLifeLabel returns useful_life for sum_of_the_years_digit', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: {
        modelValue: { ...baseModel(), depreciationMethod: 'sum_of_the_years_digit' },
        moduleName: 'product',
      },
    })
    expect(wrapper.vm.$.setupState.useFullLifeLabel).toBe('useful_life')
  })

  it('useFullLifeLabel returns useful_life for double_declining_balance', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: {
        modelValue: { ...baseModel(), depreciationMethod: 'double_declining_balance' },
        moduleName: 'product',
      },
    })
    expect(wrapper.vm.$.setupState.useFullLifeLabel).toBe('useful_life')
  })

  it('useFullLifeLabel returns useful_life for straight_line with useful_life type', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: {
        modelValue: {
          ...baseModel(),
          depreciationMethod: 'straight_line',
          depreciationType: 'useful_life',
        },
        moduleName: 'product',
      },
    })
    expect(wrapper.vm.$.setupState.useFullLifeLabel).toBe('useful_life')
  })

  it('useFullLifeLabel returns depreciation_percent_year for straight_line with percentage', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: {
        modelValue: {
          ...baseModel(),
          depreciationMethod: 'straight_line',
          depreciationType: 'percentage',
        },
        moduleName: 'product',
      },
    })
    expect(wrapper.vm.$.setupState.useFullLifeLabel).toBe('depreciation_percent_year')
  })

  it('useFullLifeLabel default returns useful_life for none method', () => {
    const wrapper = shallowMount(DepreciationForm, {
      props: {
        modelValue: { ...baseModel(), depreciationMethod: 'none' },
        moduleName: 'product',
      },
    })
    expect(wrapper.vm.$.setupState.useFullLifeLabel).toBe('useful_life')
  })

  it('watcher calls resetForm when method changes and no id', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(DepreciationForm, {
      props: { modelValue: baseModel(), moduleName: 'product', resetForm },
    })
    await wrapper.setProps({
      modelValue: { ...baseModel(), depreciationMethod: 'declining_balance' },
    })
    expect(resetForm).toHaveBeenCalled()
  })

  it('watcher skips resetForm when id present', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(DepreciationForm, {
      props: { modelValue: { ...baseModel(), id: 1 }, moduleName: 'product', resetForm },
    })
    await wrapper.setProps({
      modelValue: { ...baseModel(), id: 1, depreciationMethod: 'declining_balance' },
    })
    expect(resetForm).not.toHaveBeenCalled()
  })

  describe('v-model wiring', () => {
    const mountIt = (model, props = {}) =>
      mount(DepreciationForm, { props: { modelValue: model, moduleName: 'asset', ...props } })
    const formItem = (w, id) =>
      w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('writes every form item v-model back to the model', () => {
      const model = { ...baseModel(), salvageValueType: 'fixed_amount' }
      const w = mountIt(model)
      formItem(w, 'depreciation-method-picker').vm.$emit('update:modelValue', 'declining_balance')
      formItem(w, 'depreciation-type-radio').vm.$emit('update:modelValue', 'percentage')
      formItem(w, 'usefull-life-input').vm.$emit('update:modelValue', 12)
      formItem(w, 'salvage-value-type-radio').vm.$emit('update:modelValue', 'fixed_amount')
      formItem(w, 'salvage-amount-input').vm.$emit('update:modelValue', 55)
      expect(model).toMatchObject({
        depreciationMethod: 'declining_balance',
        depreciationType: 'percentage',
        usefulLife: 12,
        salvageAmount: 55,
      })
    })

    it('writes inner control v-models back to the model', () => {
      const model = baseModel()
      const w = mountIt(model)
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit(
        'update:modelValue',
        'sum_of_the_years_digit'
      )
      const radios = w.findAllComponents({ name: 'MRadioGroup' })
      radios[0].vm.$emit('update:modelValue', 'percentage')
      radios[1].vm.$emit('update:modelValue', 'percent_amount')
      const inputs = w.findAllComponents({ name: 'MInputNumber' })
      inputs[0].vm.$emit('update:modelValue', 7)
      inputs[1].vm.$emit('update:modelValue', 9)
      w.findComponent({ name: 'CurrencyPicker' }).vm.$emit('update:modelValue', 3)
      expect(model).toMatchObject({
        depreciationMethod: 'sum_of_the_years_digit',
        depreciationType: 'percentage',
        salvageValueType: 'percent_amount',
        usefulLife: 7,
        salvageAmount: 9,
        currencyId: 3,
      })
    })

    it('writes salvage percentage inputs when salvage type is percent', () => {
      const model = { ...baseModel(), salvageValueType: 'percent_amount' }
      const w = mountIt(model)
      expect(w.find('#salvage-amount-input').exists()).toBe(false)
      formItem(w, 'salvage-percent-input').vm.$emit('update:modelValue', 20)
      w.findAllComponents({ name: 'MInputNumber' })[1].vm.$emit('update:modelValue', 25)
      expect(model.salvagePercentage).toBe(25)
    })

    it('hides the details when no method is selected', () => {
      const w = mountIt({ ...baseModel(), depreciationMethod: 'none' }, { moduleName: 'product' })
      expect(w.find('#usefull-life-input').exists()).toBe(false)
      expect(w.find('#depreciation-type-radio').exists()).toBe(false)
    })

    it('hides the type radio for non straight-line/declining methods', () => {
      const w = mountIt({ ...baseModel(), depreciationMethod: 'sum_of_the_years_digit' })
      expect(w.find('#depreciation-type-radio').exists()).toBe(false)
      expect(w.find('#usefull-life-input').exists()).toBe(true)
      expect(w.text()).toContain('years')
    })

    it('shows months for useful_life type and % for percentage type', () => {
      expect(mountIt(baseModel()).text()).toContain('months')
      const pct = mountIt({ ...baseModel(), depreciationType: 'percentage' })
      expect(pct.find('#usefull-life-input').text()).toContain('%')
      expect(pct.find('#usefull-life-input').text()).not.toContain('months')
    })

    it('disables the method picker for a saved asset using product-level derivation', () => {
      const saved = { ...baseModel(), id: 4, depreciationDerivation: 'product_level' }
      expect(
        mountIt(saved).findComponent({ name: 'FlotoDropdownPicker' }).attributes('disabled')
      ).toBe('true')
      expect(
        mountIt(saved, { moduleName: 'product' })
          .findComponent({ name: 'FlotoDropdownPicker' })
          .attributes('disabled')
      ).toBe('false')
      expect(
        mountIt(baseModel(), { disabled: true })
          .findComponent({ name: 'FlotoDropdownPicker' })
          .attributes('disabled')
      ).toBe('true')
    })

    it('resets type and salvage type to defaults on method change for a new record', async () => {
      const resetForm = vi.fn()
      const model = {
        ...baseModel(),
        depreciationType: 'percentage',
        salvageValueType: 'percent_amount',
      }
      const w = mountIt(model, { resetForm })
      await w.setProps({ modelValue: { ...model, depreciationMethod: 'declining_balance' } })
      expect(resetForm).toHaveBeenCalledWith({
        ...model,
        depreciationMethod: 'declining_balance',
        depreciationType: 'useful_life',
        salvageValueType: 'fixed_amount',
      })
    })
  })
})
