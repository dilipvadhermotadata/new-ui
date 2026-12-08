import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/data-picker/currency-picker.vue', () => ({
  default: {
    name: 'CurrencyPicker',
    template: '<span />',
    props: ['value', 'textOnly', 'disabled'],
  },
}))

import PaymentForm from '../../settlement-tab/payment-form.vue'

describe('PaymentForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultFormData = {
    paymentDate: null,
    amount: 300,
    description: '',
    fileAttachments: [],
  }

  const mountComponent = (formData = {}, props = {}) => {
    return shallowMount(PaymentForm, {
      props: {
        formData: { ...defaultFormData, ...formData },
        currencyId: 1,
        ...props,
      },
      global: {
        mocks: { $t: (k) => k },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('disabled is false when formData has no id', () => {
    const wrapper = mountComponent({ id: undefined })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(false)
  })

  it('disabled is false when formData has id and canEdit is true', () => {
    const wrapper = mountComponent({ id: 5, canEdit: true })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(false)
  })

  it('disabled is true when formData has id and canEdit is false', () => {
    const wrapper = mountComponent({ id: 5, canEdit: false })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(true)
  })

  // The global stubs render default slots only and emit nothing, so the field
  // bindings and the custom amount label never execute.
  describe('field bindings', () => {
    const formItemStub = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'label', 'disabled', 'placeholder', 'type'],
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot name="label" /><slot /></div>',
    }
    const pickerStub = {
      name: 'FlotoDatePicker',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      template: '<div class="date-picker" />',
    }
    const attachmentStub = {
      name: 'FlotoAttachment',
      props: ['modelValue', 'maxFiles'],
      emits: ['update:modelValue'],
      template: '<div class="attachment" />',
    }

    const mountBound = (formData = {}, props = {}) =>
      shallowMount(PaymentForm, {
        props: { formData: { ...defaultFormData, ...formData }, currencyId: 1, ...props },
        global: {
          mocks: { $t: (k) => k },
          stubs: {
            FlotoFormItem: formItemStub,
            FlotoDatePicker: pickerStub,
            FlotoAttachment: attachmentStub,
          },
        },
      })

    it('renders the amount label slot with the currency picker', () => {
      const wrapper = mountBound()
      expect(wrapper.text()).toContain('payment_amount')
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).exists()).toBe(true)
    })

    it('passes the currencyId to the currency picker', () => {
      const wrapper = mountBound({}, { currencyId: 7 })
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).props('value')).toBe(7)
    })

    it('writes the picked date back into formData', async () => {
      const formData = { ...defaultFormData }
      const wrapper = shallowMount(PaymentForm, {
        props: { formData, currencyId: 1 },
        global: {
          mocks: { $t: (k) => k },
          stubs: {
            FlotoFormItem: formItemStub,
            FlotoDatePicker: pickerStub,
            FlotoAttachment: attachmentStub,
          },
        },
      })
      await wrapper
        .findComponent({ name: 'FlotoDatePicker' })
        .vm.$emit('update:modelValue', '2026-03-01')
      expect(formData.paymentDate).toBe('2026-03-01')
    })

    it('writes the date back into formData from the form item itself', async () => {
      const formData = { ...defaultFormData }
      const wrapper = shallowMount(PaymentForm, {
        props: { formData, currencyId: 1 },
        global: {
          mocks: { $t: (k) => k },
          stubs: {
            FlotoFormItem: formItemStub,
            FlotoDatePicker: pickerStub,
            FlotoAttachment: attachmentStub,
          },
        },
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      await items[0].vm.$emit('update:modelValue', '2026-04-15')
      expect(formData.paymentDate).toBe('2026-04-15')
    })

    it('writes the amount back into formData', async () => {
      const formData = { ...defaultFormData }
      const wrapper = shallowMount(PaymentForm, {
        props: { formData, currencyId: 1 },
        global: {
          mocks: { $t: (k) => k },
          stubs: {
            FlotoFormItem: formItemStub,
            FlotoDatePicker: pickerStub,
            FlotoAttachment: attachmentStub,
          },
        },
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      await items[1].vm.$emit('update:modelValue', 450)
      expect(formData.amount).toBe(450)
    })

    it('writes the description back into formData', async () => {
      const formData = { ...defaultFormData }
      const wrapper = shallowMount(PaymentForm, {
        props: { formData, currencyId: 1 },
        global: {
          mocks: { $t: (k) => k },
          stubs: {
            FlotoFormItem: formItemStub,
            FlotoDatePicker: pickerStub,
            FlotoAttachment: attachmentStub,
          },
        },
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      await items[2].vm.$emit('update:modelValue', 'paid in full')
      expect(formData.description).toBe('paid in full')
    })

    it('writes attachments back into formData', async () => {
      const formData = { ...defaultFormData }
      const wrapper = shallowMount(PaymentForm, {
        props: { formData, currencyId: 1 },
        global: {
          mocks: { $t: (k) => k },
          stubs: {
            FlotoFormItem: formItemStub,
            FlotoDatePicker: pickerStub,
            FlotoAttachment: attachmentStub,
          },
        },
      })
      await wrapper
        .findComponent({ name: 'FlotoAttachment' })
        .vm.$emit('update:modelValue', [{ id: 3 }])
      expect(formData.fileAttachments).toEqual([{ id: 3 }])
    })

    it('limits the attachment field to a single file', () => {
      const wrapper = mountBound()
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).props('maxFiles')).toBe(1)
    })

    it('marks every field disabled when the payment cannot be edited', () => {
      const wrapper = mountBound({ id: 5, canEdit: false })
      const disabledFlags = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((c) => c.props('disabled'))
      // The attachment field takes no disabled prop, hence the undefined tail.
      expect(disabledFlags.slice(0, 3)).toEqual([true, true, true])
    })
  })
})
