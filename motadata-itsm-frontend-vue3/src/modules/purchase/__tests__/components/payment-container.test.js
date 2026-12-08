import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (val) => String(val) }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => (val ? String(val) : ''),
}))

const mockGetPaymentApi = vi.fn()
const mockDeletePaymentApi = vi.fn()
const mockUpdatePaymentApi = vi.fn()
const mockCreatePaymentApi = vi.fn()

vi.mock('../../payment-api', () => ({
  getPaymentApi: (...args) => mockGetPaymentApi(...args),
  deletePaymentApi: (...args) => mockDeletePaymentApi(...args),
  updatePaymentApi: (...args) => mockUpdatePaymentApi(...args),
  createPaymentApi: (...args) => mockCreatePaymentApi(...args),
}))

vi.mock('../../components/settlement-tab/payment-form.vue', () => ({
  default: { name: 'PaymentForm', template: '<div />', props: ['formData', 'currencyId'] },
}))

import PaymentContainer from '../../components/settlement-tab/payment-container.vue'

describe('PaymentContainer', () => {
  const defaultProps = {
    resourceId: 42,
    resource: { id: 42, currencyId: 1 },
    disabled: false,
    hasActions: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetPaymentApi.mockResolvedValue({ objectList: [], totalCount: 0 })
    mockDeletePaymentApi.mockResolvedValue({})
    mockUpdatePaymentApi.mockResolvedValue({})
    mockCreatePaymentApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) => {
    return shallowMount(PaymentContainer, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns returns base columns when hasActions is false', () => {
    const wrapper = mountComponent({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('tableColumns includes actions column when hasActions is true', () => {
    const wrapper = mountComponent({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('getPayment calls getPaymentApi with resourceId', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.getPayment(10, 0)
    expect(mockGetPaymentApi).toHaveBeenCalledWith(42, expect.any(Object), 10, 0)
  })

  it('deletePayment calls deletePaymentApi and emits refresh', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.deletePayment({ id: 5 })
    await flushPromises()
    expect(mockDeletePaymentApi).toHaveBeenCalledWith(5)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('updatePayment calls updatePaymentApi and emits refresh', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.updatePayment({ id: 5, amount: 300 })
    await flushPromises()
    expect(mockUpdatePaymentApi).toHaveBeenCalledWith({ id: 5, amount: 300 })
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('addPayment calls createPaymentApi with resourceId and enabled flag', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.addPayment({ amount: 150 })
    await flushPromises()
    expect(mockCreatePaymentApi).toHaveBeenCalledWith(42, { amount: 150, enabled: true })
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })
})

// FlotoCrudContainer's global stub renders only the default slot, leaving every
// add-control, form and column slot in this component unexercised.
describe('PaymentContainer — crud container slots', () => {
  const create = vi.fn()
  const refreshList = vi.fn()
  const submit = vi.fn()
  const cancel = vi.fn()
  const edit = vi.fn()
  const remove = vi.fn()

  const baseProps = {
    resourceId: 42,
    resource: { id: 42, currencyId: 1 },
    disabled: false,
    hasActions: false,
  }

  const crudStub = (formItem = {}, rows = []) => ({
    name: 'FlotoCrudContainer',
    props: {
      asTable: { type: Boolean, default: false },
      prependNewItem: { type: Boolean, default: false },
      searchable: { type: Boolean, default: false },
      scrollable: { type: Boolean, default: true },
      fetchFn: { type: Function, default: undefined },
      deleteFn: { type: Function, default: undefined },
      createFn: { type: Function, default: undefined },
      updateFn: { type: Function, default: undefined },
      columns: { type: Array, default: () => [] },
    },
    setup: () => ({
      create,
      refreshList,
      submit,
      cancel,
      edit,
      remove,
      formItem,
      rows,
      processing: false,
    }),
    template: `<div>
      <div class="add-controls"><slot name="add-controls" :create="create" :refreshList="refreshList" /></div>
      <div class="form-header"><slot name="form-header" :item="formItem" /></div>
      <div class="form-items"><slot name="form-items" :item="formItem" /></div>
      <div class="form-actions">
        <slot name="form-actions" :submit="submit" :cancel="cancel" :item="formItem" :processing="processing" />
      </div>
      <table><tbody>
        <tr v-for="row in rows" :key="row.id" class="row">
          <slot name="paymentDate" :item="row" />
          <slot name="amount" :item="row" />
          <slot name="description" :item="row" />
          <slot name="attachment" :item="row" />
          <slot name="createdBy" :item="row" />
          <slot name="actions" :item="row" :remove="remove" :edit="edit" />
        </tr>
      </tbody></table>
    </div>`,
  })

  const otherStubs = {
    MInput: {
      name: 'MInput',
      props: { modelValue: { default: '' }, placeholder: { type: String, default: undefined } },
      emits: ['update:modelValue', 'enterKey'],
      template: '<div class="m-input"><slot name="prefix" /></div>',
    },
    MButton: {
      name: 'MButton',
      props: {
        loading: { type: Boolean, default: false },
        variant: { type: String, default: undefined },
      },
      template: '<button><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
    FlotoAttachment: {
      name: 'FlotoAttachment',
      props: { modelValue: { default: undefined }, onlyList: { type: Boolean, default: false } },
      template: '<div class="attachment" />',
    },
    FlotoTechnicianPicker: {
      name: 'FlotoTechnicianPicker',
      props: { modelValue: { default: undefined }, disabled: { type: Boolean, default: false } },
      template: '<div class="technician" />',
    },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: {
        onlyIcon: { type: Boolean, default: false },
        message: { type: String, default: undefined },
      },
      emits: ['confirm'],
      template: '<button class="delete-btn" />',
    },
  }

  const mountCrud = (props = {}, formItem = {}, rows = []) =>
    shallowMount(PaymentContainer, {
      props: { ...baseProps, ...props },
      global: { stubs: { FlotoCrudContainer: crudStub(formItem, rows), ...otherStubs } },
    })

  const paymentRow = {
    id: 4,
    paymentDate: 1700000000,
    amount: 500,
    description: 'First instalment',
    fileAttachments: [{ id: 9 }],
    createdBy: 12,
    canEdit: true,
    canDelete: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetPaymentApi.mockResolvedValue({ objectList: [], totalCount: 0 })
    mockDeletePaymentApi.mockResolvedValue({})
    mockUpdatePaymentApi.mockResolvedValue({})
    mockCreatePaymentApi.mockResolvedValue({})
  })

  it('wires the crud handlers and column set into the container', () => {
    const wrapper = mountCrud({ hasActions: true })
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('asTable')).toBe(true)
    expect(crud.props('prependNewItem')).toBe(true)
    expect(crud.props('scrollable')).toBe(false)
    expect(typeof crud.props('fetchFn')).toBe('function')
    expect(typeof crud.props('deleteFn')).toBe('function')
    expect(typeof crud.props('createFn')).toBe('function')
    expect(typeof crud.props('updateFn')).toBe('function')
    expect(crud.props('columns').map((c) => c.key)).toEqual([
      'paymentDate',
      'amount',
      'description',
      'attachment',
      'createdBy',
      'actions',
    ])
  })

  describe('add controls', () => {
    it('hides the search box when the list is not searchable', () => {
      const wrapper = mountCrud({ searchable: false })
      expect(wrapper.findComponent({ name: 'MInput' }).exists()).toBe(false)
    })

    it('renders the search box with its icon when searchable', () => {
      const wrapper = mountCrud({ searchable: true })
      const input = wrapper.findComponent({ name: 'MInput' })
      expect(input.exists()).toBe(true)
      expect(input.props('placeholder')).toBe('search')
      expect(input.find('[data-name="search"]').exists()).toBe(true)
    })

    it('updates the search term from the input', async () => {
      const wrapper = mountCrud({ searchable: true })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'INST-1')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('INST-1')
    })

    it('refreshes the list on enter', async () => {
      const wrapper = mountCrud({ searchable: true })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('searches with the current term once set', async () => {
      const wrapper = mountCrud({ searchable: true })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'INST-1')
      await wrapper.vm.$.setupState.getPayment(10, 0)
      expect(mockGetPaymentApi).toHaveBeenCalledWith(42, { name: 'INST-1' }, 10, 0)
    })

    it('offers the add button when not disabled and creates on click', async () => {
      const wrapper = mountCrud({ disabled: false })
      const addBtn = wrapper.find('.add-controls button')
      expect(addBtn.text()).toBe('add_payment')
      await addBtn.trigger('click')
      expect(create).toHaveBeenCalledTimes(1)
    })

    it('hides the add button when disabled', () => {
      const wrapper = mountCrud({ disabled: true })
      expect(wrapper.find('.add-controls button').exists()).toBe(false)
    })
  })

  describe('form slots', () => {
    it('titles the form for a new payment', () => {
      const wrapper = mountCrud({}, {})
      expect(wrapper.find('.form-header').text()).toBe('add_payment')
    })

    it('titles the form for an existing payment', () => {
      const wrapper = mountCrud({}, { id: 4 })
      expect(wrapper.find('.form-header').text()).toBe('edit_payment')
    })

    it('passes the edited item and currency into the payment form', () => {
      const item = { id: 4, amount: 500 }
      const wrapper = mountCrud({}, item)
      const form = wrapper.findComponent({ name: 'PaymentForm' })
      expect(form.props('formData')).toEqual(item)
      expect(form.props('currencyId')).toBe(1)
    })

    it('labels the primary action add for a new payment and submits', async () => {
      const wrapper = mountCrud({}, {})
      const btn = wrapper.find('#add-update-btn')
      expect(btn.text()).toBe('add')
      await btn.trigger('click')
      expect(submit).toHaveBeenCalledTimes(1)
    })

    it('labels the primary action update for an existing payment', () => {
      const wrapper = mountCrud({}, { id: 4 })
      expect(wrapper.find('#add-update-btn').text()).toBe('update')
    })

    it('cancels through the cancel button', async () => {
      const wrapper = mountCrud({}, {})
      const btn = wrapper.find('#cancel-btn')
      expect(btn.text()).toBe('cancel')
      await btn.trigger('click')
      expect(cancel).toHaveBeenCalledTimes(1)
    })
  })

  describe('table cells', () => {
    it('formats the payment date', () => {
      const wrapper = mountCrud({}, {}, [paymentRow])
      expect(wrapper.findAll('td')[0].text()).toBe('1700000000')
    })

    it('formats a non-zero amount as currency', () => {
      const wrapper = mountCrud({}, {}, [paymentRow])
      expect(wrapper.findAll('td')[1].text()).toBe('500')
    })

    it('falls back to --- when the amount is missing', () => {
      const wrapper = mountCrud({}, {}, [{ ...paymentRow, amount: 0 }])
      expect(wrapper.findAll('td')[1].text()).toBe('---')
    })

    it('falls back to --- when the description is empty', () => {
      const wrapper = mountCrud({}, {}, [{ ...paymentRow, description: '' }])
      expect(wrapper.findAll('td')[2].text()).toBe('---')
    })

    it('lists attachments read-only', () => {
      const wrapper = mountCrud({}, {}, [paymentRow])
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      expect(attachment.props('modelValue')).toEqual([{ id: 9 }])
      expect(attachment.props('onlyList')).toBe(true)
    })

    it('shows the creator as a disabled technician picker', () => {
      const wrapper = mountCrud({}, {}, [paymentRow])
      const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
      expect(picker.props('modelValue')).toBe(12)
      expect(picker.props('disabled')).toBe(true)
    })
  })

  describe('row actions', () => {
    it('removes the row when the delete button confirms', async () => {
      const wrapper = mountCrud({}, {}, [paymentRow])
      const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.props('message')).toBe('confirm_delete_item')
      expect(del.props('onlyIcon')).toBe(true)
      await del.vm.$emit('confirm')
      expect(remove).toHaveBeenCalledTimes(1)
    })

    it('keeps the delete button visible for a deletable row on an enabled list', () => {
      const wrapper = mountCrud({ disabled: false }, {}, [paymentRow])
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).classes()).not.toContain('invisible')
    })

    it('hides the delete button when the row cannot be deleted', () => {
      const wrapper = mountCrud({ disabled: false }, {}, [{ ...paymentRow, canDelete: false }])
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain('invisible')
    })

    it('hides the delete button when the list is disabled', () => {
      const wrapper = mountCrud({ disabled: true }, {}, [paymentRow])
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain('invisible')
    })
  })
})
