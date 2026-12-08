import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// Locally mocked with declared props so .props()/.emit() work on them.
// (Global Floto*/M* stubs declare no props -- use .attributes() for those.)
vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: {
    name: 'VendorPicker',
    props: { modelValue: { default: undefined }, placeholder: { default: undefined } },
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/data-picker/product-picker.vue', () => ({
  default: {
    name: 'ProductPicker',
    props: { modelValue: { default: undefined }, placeholder: { default: undefined } },
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: {
    name: 'CurrencyPicker',
    props: { modelValue: { default: undefined }, allowClear: { default: undefined } },
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import ProductVendorForm from '../product-vendor-form.vue'

const makeFormData = (overrides = {}) => ({
  vendorId: undefined,
  productId: undefined,
  price: undefined,
  currencyId: undefined,
  taxRate: undefined,
  maintenanceVendorId: undefined,
  year: undefined,
  month: undefined,
  description: undefined,
  ...overrides,
})

const mountForm = (props = {}) =>
  mount(ProductVendorForm, {
    props: { formData: makeFormData(), type: 'vendor', ...props },
  })

// FlotoFormItem is a global stub rendering only its default slot, so the id
// lands as a plain attribute on the stub element.
const formItemById = (wrapper, id) =>
  wrapper.findAll('.stub-FlotoFormItem').find((w) => w.attributes('id') === id)

describe('product-vendor-form', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(mountForm().exists()).toBe(true)
    })

    it('renders the vendor picker form item when type is vendor', () => {
      const wrapper = mountForm({ type: 'vendor' })
      expect(formItemById(wrapper, 'vendor-id-picker')).toBeDefined()
      expect(formItemById(wrapper, 'product-id-picker')).toBeUndefined()
    })

    it('renders the product picker form item when type is product', () => {
      const wrapper = mountForm({ type: 'product' })
      expect(formItemById(wrapper, 'product-id-picker')).toBeDefined()
      expect(formItemById(wrapper, 'vendor-id-picker')).toBeUndefined()
    })

    it('renders neither picker form item for an unknown type', () => {
      const wrapper = mountForm({ type: 'something-else' })
      expect(formItemById(wrapper, 'vendor-id-picker')).toBeUndefined()
      expect(formItemById(wrapper, 'product-id-picker')).toBeUndefined()
    })

    it('renders two vendor pickers for the vendor type (subject and maintenance)', () => {
      const wrapper = mountForm({ type: 'vendor' })
      expect(wrapper.findAllComponents({ name: 'VendorPicker' })).toHaveLength(2)
      expect(wrapper.findAllComponents({ name: 'ProductPicker' })).toHaveLength(0)
    })

    it('renders one vendor picker and one product picker for the product type', () => {
      const wrapper = mountForm({ type: 'product' })
      expect(wrapper.findAllComponents({ name: 'VendorPicker' })).toHaveLength(1)
      expect(wrapper.findAllComponents({ name: 'ProductPicker' })).toHaveLength(1)
    })

    it('always renders the maintenance vendor form item regardless of type', () => {
      expect(formItemById(mountForm({ type: 'vendor' }), 'maintenance-vendor-id')).toBeDefined()
      expect(formItemById(mountForm({ type: 'product' }), 'maintenance-vendor-id')).toBeDefined()
    })

    it('renders the shared form items', () => {
      const wrapper = mountForm()
      ;['price-input', 'tax-rate', 'year-input', 'month-input', 'description-input'].forEach(
        (id) => {
          expect(formItemById(wrapper, id)).toBeDefined()
        }
      )
    })

    it('renders one currency picker inside the price input group', () => {
      expect(mountForm().findAllComponents({ name: 'CurrencyPicker' })).toHaveLength(1)
    })

    it('renders three numeric inputs: price, year and month', () => {
      expect(mountForm().findAllComponents({ name: 'MInputNumber' })).toHaveLength(3)
    })

    it('labels fields with translation keys, not English copy', () => {
      const html = mountForm().html()
      expect(html).toContain('tax_rate')
      expect(html).toContain('years')
      expect(html).toContain('months')
    })
  })

  describe('passing existing values down', () => {
    it('seeds the vendor picker from formData.vendorId', () => {
      const wrapper = mountForm({ formData: makeFormData({ vendorId: 7 }), type: 'vendor' })
      expect(wrapper.findAllComponents({ name: 'VendorPicker' })[0].props('modelValue')).toBe(7)
    })

    it('seeds the product picker from formData.productId', () => {
      const wrapper = mountForm({ formData: makeFormData({ productId: 9 }), type: 'product' })
      expect(wrapper.findComponent({ name: 'ProductPicker' }).props('modelValue')).toBe(9)
    })

    it('seeds the maintenance vendor picker from formData.maintenanceVendorId', () => {
      const wrapper = mountForm({
        formData: makeFormData({ maintenanceVendorId: 4 }),
        type: 'product',
      })
      expect(wrapper.findComponent({ name: 'VendorPicker' }).props('modelValue')).toBe(4)
    })

    it('seeds the currency picker from formData.currencyId', () => {
      const wrapper = mountForm({ formData: makeFormData({ currencyId: 3 }) })
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).props('modelValue')).toBe(3)
    })

    it('disables clearing on the currency picker', () => {
      expect(mountForm().findComponent({ name: 'CurrencyPicker' }).props('allowClear')).toBe(false)
    })
  })

  describe('v-model bindings write back into the formData prop', () => {
    // The component has no emits of its own -- every v-model mutates the
    // formData object it was handed, so assertions read that same object.

    it('binds the vendor picker to formData.vendorId', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData, type: 'vendor' })
      await wrapper.findAllComponents({ name: 'VendorPicker' })[0].vm.$emit('update:modelValue', 42)
      expect(formData.vendorId).toBe(42)
    })

    it('binds the product picker to formData.productId', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData, type: 'product' })
      await wrapper.findComponent({ name: 'ProductPicker' }).vm.$emit('update:modelValue', 11)
      expect(formData.productId).toBe(11)
    })

    it('binds the maintenance vendor picker to formData.maintenanceVendorId', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData, type: 'product' })
      await wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('update:modelValue', 5)
      expect(formData.maintenanceVendorId).toBe(5)
      expect(formData.vendorId).toBeUndefined()
    })

    it('keeps the subject and maintenance vendor bindings separate', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData, type: 'vendor' })
      const pickers = wrapper.findAllComponents({ name: 'VendorPicker' })
      await pickers[0].vm.$emit('update:modelValue', 1)
      await pickers[1].vm.$emit('update:modelValue', 2)
      expect(formData.vendorId).toBe(1)
      expect(formData.maintenanceVendorId).toBe(2)
    })

    it('binds the currency picker to formData.currencyId', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData })
      await wrapper.findComponent({ name: 'CurrencyPicker' }).vm.$emit('update:modelValue', 3)
      expect(formData.currencyId).toBe(3)
    })

    it('binds the first numeric input to formData.price', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData })
      await wrapper
        .findAllComponents({ name: 'MInputNumber' })[0]
        .vm.$emit('update:modelValue', 99.5)
      expect(formData.price).toBe(99.5)
    })

    it('binds the second numeric input to formData.year', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData })
      await wrapper.findAllComponents({ name: 'MInputNumber' })[1].vm.$emit('update:modelValue', 2)
      expect(formData.year).toBe(2)
      expect(formData.month).toBeUndefined()
    })

    it('binds the third numeric input to formData.month', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData })
      await wrapper.findAllComponents({ name: 'MInputNumber' })[2].vm.$emit('update:modelValue', 6)
      expect(formData.month).toBe(6)
      expect(formData.year).toBeUndefined()
    })

    it('binds the tax rate form item to formData.taxRate', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData })
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((w) => w.attributes('id') === 'tax-rate')
        .vm.$emit('update:modelValue', 18)
      await wrapper.vm.$nextTick()
      expect(formData.taxRate).toBe(18)
    })

    it('binds the description form item to formData.description', async () => {
      const formData = makeFormData()
      const wrapper = mountForm({ formData })
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((w) => w.attributes('id') === 'description-input')
        .vm.$emit('update:modelValue', 'a note')
      await wrapper.vm.$nextTick()
      expect(formData.description).toBe('a note')
    })

    it('leaves untouched fields alone when one field changes', async () => {
      const formData = makeFormData({ price: 10, currencyId: 1 })
      const wrapper = mountForm({ formData })
      await wrapper.findComponent({ name: 'CurrencyPicker' }).vm.$emit('update:modelValue', 2)
      expect(formData.currencyId).toBe(2)
      expect(formData.price).toBe(10)
    })

    it('accepts a null value to clear a picker', async () => {
      const formData = makeFormData({ vendorId: 7 })
      const wrapper = mountForm({ formData, type: 'vendor' })
      await wrapper
        .findAllComponents({ name: 'VendorPicker' })[0]
        .vm.$emit('update:modelValue', null)
      expect(formData.vendorId).toBeNull()
    })
  })

  describe('reactivity to prop changes', () => {
    it('re-renders the picker when the type prop changes', async () => {
      const wrapper = mountForm({ type: 'vendor' })
      expect(wrapper.findAllComponents({ name: 'ProductPicker' })).toHaveLength(0)
      await wrapper.setProps({ type: 'product' })
      expect(wrapper.findAllComponents({ name: 'ProductPicker' })).toHaveLength(1)
      expect(wrapper.findAllComponents({ name: 'VendorPicker' })).toHaveLength(1)
    })

    it('pushes an externally updated formData value down to the picker', async () => {
      const wrapper = mountForm({ formData: makeFormData({ currencyId: 1 }) })
      await wrapper.setProps({ formData: makeFormData({ currencyId: 8 }) })
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).props('modelValue')).toBe(8)
    })
  })
})
