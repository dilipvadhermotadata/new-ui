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

import InvoiceForm from '../../settlement-tab/invoice-form.vue'

describe('InvoiceForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultFormData = {
    invoiceNumber: 'INV-001',
    billDate: null,
    amount: 500,
    dueDate: null,
    description: '',
    fileAttachments: [],
  }

  const mountComponent = (formData = {}, props = {}) => {
    return shallowMount(InvoiceForm, {
      props: {
        formData: { ...defaultFormData, ...formData },
        currencyId: 1,
        ...props,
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
    const wrapper = mountComponent({ id: 10, canEdit: true })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(false)
  })

  it('disabled is true when formData has id and canEdit is false', () => {
    const wrapper = mountComponent({ id: 10, canEdit: false })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(true)
  })

  it('disabled is false when formData has id but canEdit is undefined (treated as falsy → disabled)', () => {
    const wrapper = mountComponent({ id: 10, canEdit: undefined })
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(true)
  })

  // The global stubs render default slots only and emit nothing, so the six
  // field bindings and the custom amount label never execute.
  describe('field bindings', () => {
    const formItemStub = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'label', 'disabled', 'placeholder', 'type'],
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot name="label" /><slot /></div>',
    }
    const pickerStub = {
      name: 'FlotoDatePicker',
      props: ['modelValue', 'placeholder'],
      emits: ['update:modelValue'],
      template: '<div class="date-picker" />',
    }
    const attachmentStub = {
      name: 'FlotoAttachment',
      props: ['modelValue', 'maxFiles'],
      emits: ['update:modelValue'],
      template: '<div class="attachment" />',
    }

    const stubs = {
      FlotoFormItem: formItemStub,
      FlotoDatePicker: pickerStub,
      FlotoAttachment: attachmentStub,
    }

    // Field order in the template; index into the FlotoFormItem list.
    const FIELD = {
      invoiceNumber: 0,
      billDate: 1,
      amount: 2,
      dueDate: 3,
      description: 4,
      attachment: 5,
    }

    const mountBound = (formData = {}, props = {}) => {
      const data = { ...defaultFormData, ...formData }
      const wrapper = shallowMount(InvoiceForm, {
        props: { formData: data, currencyId: 1, ...props },
        global: { stubs },
      })
      return { wrapper, data }
    }

    it('renders the amount label slot with the currency picker', () => {
      const { wrapper } = mountBound()
      expect(wrapper.text()).toContain('invoice_amount')
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).exists()).toBe(true)
    })

    it('passes the currencyId to the currency picker', () => {
      const { wrapper } = mountBound({}, { currencyId: 9 })
      expect(wrapper.findComponent({ name: 'CurrencyPicker' }).props('value')).toBe(9)
    })

    it.each([
      ['invoiceNumber', 'INV-777'],
      ['billDate', '2026-01-05'],
      ['amount', 640],
      ['dueDate', '2026-02-05'],
      ['description', 'net 30'],
      ['fileAttachments', [{ id: 2 }]],
    ])('writes %s back into formData', async (key, value) => {
      const { wrapper, data } = mountBound()
      const index = FIELD[key === 'fileAttachments' ? 'attachment' : key]
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      await items[index].vm.$emit('update:modelValue', value)
      expect(data[key]).toEqual(value)
    })

    it('writes the bill date back from its date picker', async () => {
      const { wrapper, data } = mountBound()
      const pickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      await pickers[0].vm.$emit('update:modelValue', '2026-06-01')
      expect(data.billDate).toBe('2026-06-01')
    })

    it('writes the due date back from its date picker', async () => {
      const { wrapper, data } = mountBound()
      const pickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      await pickers[1].vm.$emit('update:modelValue', '2026-07-01')
      expect(data.dueDate).toBe('2026-07-01')
    })

    it('writes attachments back from the attachment field', async () => {
      const { wrapper, data } = mountBound()
      await wrapper
        .findComponent({ name: 'FlotoAttachment' })
        .vm.$emit('update:modelValue', [{ id: 5 }])
      expect(data.fileAttachments).toEqual([{ id: 5 }])
    })

    it('limits the attachment field to a single file', () => {
      const { wrapper } = mountBound()
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).props('maxFiles')).toBe(1)
    })

    it('renders all six fields', () => {
      const { wrapper } = mountBound()
      expect(wrapper.findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(6)
    })

    it('disables every editable field when the invoice cannot be edited', () => {
      const { wrapper } = mountBound({ id: 10, canEdit: false })
      const flags = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((c) => c.props('disabled'))
      // The attachment field takes no disabled prop, hence the undefined tail.
      expect(flags.slice(0, 5)).toEqual([true, true, true, true, true])
    })

    it('leaves fields enabled for an editable invoice', () => {
      const { wrapper } = mountBound({ id: 10, canEdit: true })
      const flags = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((c) => c.props('disabled'))
      expect(flags.slice(0, 5)).toEqual([false, false, false, false, false])
    })
  })
})
