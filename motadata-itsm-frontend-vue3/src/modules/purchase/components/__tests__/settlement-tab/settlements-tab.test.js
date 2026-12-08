import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '5' }, query: {}, meta: {}, name: 'purchase.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] }, preferences: { value: {} } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: { value: {} } }),
}))

const mockInvoiceCreate = vi.fn()
const mockPaymentCreate = vi.fn()
vi.mock('../../settlement-tab/invoice-container.vue', () => ({
  default: {
    name: 'InvoiceContainer',
    template: '<div />',
    props: {
      disabled: Boolean,
      hasActions: Boolean,
      hideAddControls: Boolean,
      resource: Object,
      resourceId: Number,
    },
    emits: ['refresh'],
    methods: { create: (...a) => mockInvoiceCreate(...a) },
  },
}))

vi.mock('../../settlement-tab/payment-container.vue', () => ({
  default: {
    name: 'PaymentContainer',
    template: '<div />',
    props: {
      disabled: Boolean,
      hasActions: Boolean,
      hideAddControls: Boolean,
      resource: Object,
      resourceId: Number,
    },
    emits: ['refresh'],
    methods: { create: (...a) => mockPaymentCreate(...a) },
  },
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount, _c, mode) =>
      mode === 'code' ? `${Number(amount).toFixed(2)} USD` : Number(amount).toFixed(2),
  }),
}))

const mockGetInvoicesApi = vi.fn().mockResolvedValue({ items: [], total: 2 })
const mockGetPaymentApi = vi.fn().mockResolvedValue({ items: [], total: 1 })
vi.mock('../../../invoice-api', () => ({ getInvoicesApi: (...a) => mockGetInvoicesApi(...a) }))
vi.mock('../../../payment-api', () => ({ getPaymentApi: (...a) => mockGetPaymentApi(...a) }))

vi.mock('@components/overview/overview-layout.vue', () => ({
  default: { name: 'OverviewLayout', props: ['sections'], template: '<div class="overview" />' },
}))

import SettlementsTab from '../../settlement-tab/settlements-tab.vue'

describe('SettlementsTab', () => {
  const defaultProps = {
    disabled: false,
    defaultActive: undefined,
    resourceId: 7,
    resource: {
      id: 7,
      currencyId: 4,
      totalCost: 420,
      totalInvoiceAmount: 90,
      totalPaymentAmount: 89,
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return mount(SettlementsTab, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          CustomTabs: {
            name: 'CustomTabs',
            props: ['modelValue', 'tabs'],
            template: '<div><div class="buttons"><slot name="buttons" /></div><slot /></div>',
          },
          MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults currentTab to "invoice" when no defaultActive provided', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentTab).toBe('invoice')
  })

  it('sets currentTab to defaultActive when provided', () => {
    const wrapper = mountComponent({ defaultActive: 'payment' })
    expect(wrapper.vm.currentTab).toBe('payment')
  })

  it('renders InvoiceContainer component', () => {
    const wrapper = mountComponent()
    const invoiceContainer = wrapper.findComponent({ name: 'InvoiceContainer' })
    expect(invoiceContainer.exists()).toBe(true)
  })

  // One container at a time: the active tab decides which list mounts.
  it('renders PaymentContainer only on the payment tab', () => {
    expect(mountComponent().findComponent({ name: 'PaymentContainer' }).exists()).toBe(false)
    const wrapper = mountComponent({ defaultActive: 'payment' })
    expect(wrapper.findComponent({ name: 'PaymentContainer' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'InvoiceContainer' }).exists()).toBe(false)
  })

  it('hands the containers the record and hides their own add row', () => {
    const invoice = mountComponent().findComponent({ name: 'InvoiceContainer' })
    expect(invoice.props('hideAddControls')).toBe(true)
    expect(invoice.props('resourceId')).toBe(7)
    expect(invoice.props('resource')).toEqual(defaultProps.resource)
  })

  it('draws the Add button in the tab strip and routes it to the active container', async () => {
    const wrapper = mountComponent()
    const btn = wrapper.find('.buttons button')
    expect(btn.text()).toBe('add_invoice')
    await btn.trigger('click')
    expect(mockInvoiceCreate).toHaveBeenCalled()
    const payment = mountComponent({ defaultActive: 'payment' })
    expect(payment.find('.buttons button').text()).toBe('add_payment')
    await payment.find('.buttons button').trigger('click')
    expect(mockPaymentCreate).toHaveBeenCalled()
  })

  it('hides the Add button on a disabled purchase', () => {
    expect(mountComponent({ disabled: true }).find('.buttons button').exists()).toBe(false)
  })

  it('shows the four settlement counters with amounts from the record and fetched counts', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const cards = wrapper.findComponent({ name: 'OverviewLayout' }).props('sections')[0].cards
    expect(cards.map((c) => c.id)).toEqual(['total', 'invoiced', 'paid', 'outstanding'])
    const by = Object.fromEntries(cards.map((c) => [c.id, c]))
    expect(by.total).toMatchObject({ value: '420.00', unit: 'USD' })
    expect(by.outstanding).toMatchObject({ value: '331.00', tone: 'orange' })
    expect(by.invoiced.hint).toBe('invoices_billed')
    expect(mockGetInvoicesApi).toHaveBeenCalledWith(7, {}, 1, 0)
  })

  it('refetches the counts when a list reports a change', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    mockGetInvoicesApi.mockClear()
    wrapper.findComponent({ name: 'InvoiceContainer' }).vm.$emit('refresh')
    expect(mockGetInvoicesApi).toHaveBeenCalledTimes(1)
  })

  it('passes disabled prop to InvoiceContainer', () => {
    const wrapper = mountComponent({ disabled: true })
    const invoiceContainer = wrapper.findComponent({ name: 'InvoiceContainer' })
    expect(invoiceContainer.props('disabled')).toBe(true)
  })

  it('passes disabled prop to PaymentContainer', () => {
    const wrapper = mountComponent({ disabled: true, defaultActive: 'payment' })
    const paymentContainer = wrapper.findComponent({ name: 'PaymentContainer' })
    expect(paymentContainer.props('disabled')).toBe(true)
  })

  it('InvoiceContainer refresh emits refresh with settlements array', async () => {
    const wrapper = mountComponent()
    const invoiceContainer = wrapper.findComponent({ name: 'InvoiceContainer' })
    invoiceContainer.vm.$emit('refresh')
    await nextTick()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0][0]).toEqual(['settlements'])
  })

  it('PaymentContainer refresh emits refresh with settlements and payment', async () => {
    const wrapper = mountComponent({ defaultActive: 'payment' })
    const paymentContainer = wrapper.findComponent({ name: 'PaymentContainer' })
    paymentContainer.vm.$emit('refresh')
    await nextTick()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0][0]).toEqual(['settlements', 'payment'])
  })

  it('passes hasActions as true when not disabled', () => {
    const wrapper = mountComponent({ disabled: false })
    const invoiceContainer = wrapper.findComponent({ name: 'InvoiceContainer' })
    expect(invoiceContainer.props('hasActions')).toBe(true)
  })

  it('passes hasActions as false when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    const invoiceContainer = wrapper.findComponent({ name: 'InvoiceContainer' })
    expect(invoiceContainer.props('hasActions')).toBe(false)
  })

  it('tracks later changes to the disabled prop', async () => {
    const wrapper = mountComponent({ disabled: false })
    await wrapper.setProps({ disabled: true })
    const invoiceContainer = wrapper.findComponent({ name: 'InvoiceContainer' })
    expect(invoiceContainer.props('disabled')).toBe(true)
    expect(invoiceContainer.props('hasActions')).toBe(false)
  })

  // The parent remounts this tab on refresh and re-seeds it from defaultActive (TFS-46681).
  it('emits inner-tab-change so the parent can re-seed defaultActive on remount', async () => {
    const wrapper = mountComponent()
    wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'payment')
    await nextTick()
    expect(wrapper.emitted('inner-tab-change')).toEqual([['payment']])
  })
})
