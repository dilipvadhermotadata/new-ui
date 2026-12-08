import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { id: '5' },
    query: {},
    meta: {},
    name: 'purchase.create',
    fullPath: '/purchase/create',
  }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    PURCHASE: 'purchase',
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))

const mockUser = { id: 42, name: 'Test User' }
vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

vi.mock('../../purchase-api', () => ({
  searchPurchasesApi: vi.fn().mockImplementation(() => new Promise(() => {})),
  getApi: vi.fn().mockImplementation(() => new Promise(() => {})),
  createApi: vi.fn().mockImplementation(() => new Promise(() => {})),
  updateApi: vi.fn().mockImplementation(() => new Promise(() => {})),
  deleteApi: vi.fn().mockImplementation(() => new Promise(() => {})),
  createOrderPOApi: vi.fn(),
  bulkUpdateApi: vi.fn(),
  bulkDeleteApi: vi.fn(),
  bulkUnarchiveApi: vi.fn(),
  updateReceivedItemApi: vi.fn(),
}))

vi.mock('../../components/purchase-form.vue', () => ({
  default: { name: 'PurchaseForm', template: '<div />' },
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid-123'),
}))

import CreateView from '../create.vue'

describe('Purchase Create View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) => {
    return shallowMount(CreateView, {
      ...options,
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('defaultPurchase has correct shape with requesterId from user', () => {
    const wrapper = mountComponent()
    const defaultPurchase = wrapper.vm.defaultPurchase
    expect(defaultPurchase).toBeDefined()
    expect(defaultPurchase.requesterId).toBe(42)
    expect(defaultPurchase.shippingAddress).toEqual({})
    expect(defaultPurchase.billingAddress).toEqual({})
    expect(defaultPurchase.copyToBilling).toBe(true)
    expect(defaultPurchase.fieldValueDetails).toEqual({})
  })

  it('defaultPurchase includes signingAuthorities array with one entry', () => {
    const wrapper = mountComponent()
    const { signingAuthorities } = wrapper.vm.defaultPurchase
    expect(Array.isArray(signingAuthorities)).toBe(true)
    expect(signingAuthorities).toHaveLength(1)
    expect(signingAuthorities[0]).toMatchObject({
      signingPlace: '',
      signingAuthority: '',
    })
    expect(signingAuthorities[0].guid).toBeDefined()
  })

  it('handleFormSubmitted calls createApi with purchase data', async () => {
    const { createApi } = await import('../../purchase-api')
    const wrapper = mountComponent()
    const purchase = { id: 1, name: 'Test PO' }
    wrapper.vm.handleFormSubmitted(purchase)
    expect(createApi).toHaveBeenCalledWith(purchase)
  })

  it('handleFormSubmitted navigates to purchase view after createApi resolves', async () => {
    const { createApi } = await import('../../purchase-api')
    createApi.mockResolvedValueOnce({ id: 99 })
    const wrapper = mountComponent()
    wrapper.vm.handleFormSubmitted({ name: 'Test PO' })
    await vi.waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'purchase.view' }))
    })
  })

  it('submitForm delegates to formRef.submit', () => {
    const wrapper = mountComponent()
    const mockSubmit = vi.fn()
    wrapper.vm.formRef = { submit: mockSubmit }
    wrapper.vm.submitForm()
    expect(mockSubmit).toHaveBeenCalled()
  })
})

// FlotoPageHeader's global stub drops the after-title slot, so the create/cancel
// actions never render, and the mocked APIs never settle.
describe('Purchase Create View — header actions and submission', () => {
  const formSubmit = vi.fn()

  const stubs = {
    FlotoFixedView: { name: 'FlotoFixedView', template: '<div><slot /></div>' },
    FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: {
        useDivider: { type: Boolean, default: false },
        backLink: { type: Object, default: undefined },
        title: { type: String, default: undefined },
      },
      template: '<div class="page-header"><slot name="after-title" /></div>',
    },
    FlotoLink: {
      name: 'FlotoLink',
      props: {
        to: { type: Object, default: undefined },
        variant: { type: String, default: undefined },
      },
      template: '<a class="floto-link"><slot /></a>',
    },
    PurchaseForm: {
      name: 'PurchaseForm',
      props: { defaultValue: { type: Object, default: undefined } },
      emits: ['submit'],
      setup: () => ({ submit: formSubmit }),
      template: '<form class="purchase-form" />',
    },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false } },
      template: '<button><slot /></button>',
    },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
  }

  const mountCreate = () => shallowMount(CreateView, { global: { stubs } })
  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('titles the page and links back to the purchase list', () => {
    const wrapper = mountCreate()
    const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
    expect(header.props('title')).toBe('create_purchase_order')
    expect(header.props('useDivider')).toBe(true)
    expect(header.props('backLink')).toEqual({ name: 'purchase' })
  })

  it('renders the create and cancel actions', () => {
    const wrapper = mountCreate()
    expect(wrapper.find('button').text()).toBe('create')
    const cancel = wrapper.findComponent({ name: 'FlotoLink' })
    expect(cancel.text()).toBe('cancel')
    expect(cancel.props('to')).toEqual({ name: 'purchase' })
  })

  it('seeds the form with the current user and one blank signing authority', () => {
    const wrapper = mountCreate()
    expect(wrapper.findComponent({ name: 'PurchaseForm' }).props('defaultValue')).toEqual({
      requesterId: 42,
      shippingAddress: {},
      billingAddress: {},
      copyToBilling: true,
      fieldValueDetails: {},
      signingAuthorities: [{ guid: 'test-guid-123', signingPlace: '', signingAuthority: '' }],
    })
  })

  it('submits the child form when the create button is clicked', async () => {
    const wrapper = mountCreate()
    await wrapper.find('button').trigger('click')
    expect(formSubmit).toHaveBeenCalledTimes(1)
  })

  it('does not throw when the form ref is missing', () => {
    const wrapper = mountCreate()
    stateOf(wrapper).formRef = null
    expect(() => stateOf(wrapper).submitForm()).not.toThrow()
  })

  it('creates the purchase and navigates to its detail page', async () => {
    const { createApi } = await import('../../purchase-api')
    createApi.mockResolvedValueOnce({ id: 77 })
    const wrapper = mountCreate()
    await wrapper.findComponent({ name: 'PurchaseForm' }).vm.$emit('submit', { name: 'PO-new' })
    expect(createApi).toHaveBeenCalledWith({ name: 'PO-new' })
    expect(stateOf(wrapper).processing).toBe(true)
    await flushPromises()
    expect(mockPush).toHaveBeenCalledWith({ name: 'purchase.view', params: { id: 77 } })
    expect(stateOf(wrapper).processing).toBe(false)
  })

  it('clears the processing flag when creation fails', async () => {
    const { createApi } = await import('../../purchase-api')
    createApi.mockRejectedValueOnce(new Error('nope'))
    const wrapper = mountCreate()
    await expect(stateOf(wrapper).handleFormSubmitted({ name: 'PO-new' })).rejects.toThrow('nope')
    expect(stateOf(wrapper).processing).toBe(false)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('reflects the processing flag on the create button', async () => {
    const { createApi } = await import('../../purchase-api')
    let resolveCreate
    createApi.mockImplementationOnce(() => new Promise((r) => (resolveCreate = r)))
    const wrapper = mountCreate()
    await wrapper.findComponent({ name: 'PurchaseForm' }).vm.$emit('submit', {})
    expect(wrapper.findComponent({ name: 'MButton' }).props('loading')).toBe(true)
    resolveCreate({ id: 1 })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MButton' }).props('loading')).toBe(false)
  })
})
