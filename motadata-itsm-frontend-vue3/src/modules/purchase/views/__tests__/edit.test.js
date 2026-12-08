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
    name: 'purchase.edit',
    fullPath: '/purchase/5/edit',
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

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Test User' } },
  }),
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
  generateId: vi.fn(() => 'edit-guid-456'),
}))

import EditView from '../edit.vue'

describe('Purchase Edit View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) => {
    return shallowMount(EditView, {
      ...options,
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts in loading state', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('calls getApi on mount with PURCHASE module and route id', async () => {
    const { getApi } = await import('../../purchase-api')
    mountComponent()
    expect(getApi).toHaveBeenCalledWith('purchase', '5')
  })

  it('sets defaultPurchase after getApi resolves', async () => {
    const { getApi } = await import('../../purchase-api')
    const purchaseData = {
      id: 5,
      name: 'Test Purchase',
      signingAuthorities: [{ guid: 'existing', signingPlace: 'NY', signingAuthority: 'John' }],
    }
    getApi.mockResolvedValueOnce(purchaseData)
    const wrapper = mountComponent()
    await vi.waitFor(() => {
      expect(wrapper.vm.defaultPurchase).not.toBeNull()
    })
    expect(wrapper.vm.defaultPurchase.id).toBe(5)
    expect(wrapper.vm.loading).toBe(false)
  })

  it('adds default signingAuthority when API returns empty signingAuthorities', async () => {
    const { getApi } = await import('../../purchase-api')
    const purchaseData = {
      id: 5,
      name: 'Test Purchase',
      signingAuthorities: [],
    }
    getApi.mockResolvedValueOnce(purchaseData)
    const wrapper = mountComponent()
    await vi.waitFor(() => {
      expect(wrapper.vm.defaultPurchase).not.toBeNull()
    })
    expect(wrapper.vm.defaultPurchase.signingAuthorities).toHaveLength(1)
    expect(wrapper.vm.defaultPurchase.signingAuthorities[0]).toMatchObject({
      signingPlace: '',
      signingAuthority: '',
    })
  })

  it('adds default signingAuthority when API returns undefined signingAuthorities', async () => {
    const { getApi } = await import('../../purchase-api')
    const purchaseData = { id: 5, name: 'Test Purchase' }
    getApi.mockResolvedValueOnce(purchaseData)
    const wrapper = mountComponent()
    await vi.waitFor(() => {
      expect(wrapper.vm.defaultPurchase).not.toBeNull()
    })
    expect(wrapper.vm.defaultPurchase.signingAuthorities).toHaveLength(1)
  })

  it('navigates to 404 when getApi fails', async () => {
    const { getApi } = await import('../../purchase-api')
    getApi.mockImplementationOnce(() => Promise.reject(new Error('Not Found')))
    mountComponent()
    await vi.waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })
  })

  it('handleFormSubmitted calls updateApi with purchase data', async () => {
    const { getApi, updateApi } = await import('../../purchase-api')
    getApi.mockResolvedValueOnce({
      id: 5,
      signingAuthorities: [{ guid: 'g1', signingPlace: '', signingAuthority: '' }],
    })
    const wrapper = mountComponent()
    await vi.waitFor(() => {
      expect(wrapper.vm.defaultPurchase).not.toBeNull()
    })
    const purchase = { id: 5, name: 'Updated PO' }
    wrapper.vm.handleFormSubmitted(purchase)
    expect(updateApi).toHaveBeenCalledWith(purchase)
  })

  it('navigates to purchase view after updateApi resolves', async () => {
    const { getApi, updateApi } = await import('../../purchase-api')
    getApi.mockResolvedValueOnce({ id: 5, signingAuthorities: [] })
    updateApi.mockResolvedValueOnce({ id: 5 })
    const wrapper = mountComponent()
    await vi.waitFor(() => {
      expect(wrapper.vm.defaultPurchase).not.toBeNull()
    })
    wrapper.vm.handleFormSubmitted({ id: 5 })
    await vi.waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'purchase.view' }))
    })
  })
})

// FlotoPageHeader's global stub drops the after-title slot, and getApi never settles in
// the block above, so the loaded state is never rendered.
describe('Purchase Edit View — loading, header actions and submission', () => {
  const formSubmit = vi.fn()

  const stubs = {
    FlotoContentLoader: {
      name: 'FlotoContentLoader',
      props: {
        loading: { type: Boolean, default: false },
        skeleton: { type: String, default: undefined },
      },
      template: '<div><slot /></div>',
    },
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

  const loaded = {
    id: 12,
    name: 'PO-012',
    signingAuthorities: [{ guid: 'existing', signingPlace: 'City', signingAuthority: 'Manager' }],
  }

  const mountEdit = async (purchase = loaded) => {
    const { getApi } = await import('../../purchase-api')
    getApi.mockResolvedValueOnce(purchase)
    const wrapper = shallowMount(EditView, { global: { stubs } })
    await flushPromises()
    return wrapper
  }

  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts in a loading state with no header', async () => {
    const { getApi } = await import('../../purchase-api')
    getApi.mockImplementationOnce(() => new Promise(() => {}))
    const wrapper = shallowMount(EditView, { global: { stubs } })
    expect(stateOf(wrapper).loading).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoPageHeader' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'PurchaseForm' }).exists()).toBe(false)
  })

  it('fetches the purchase for the route id', async () => {
    const { getApi } = await import('../../purchase-api')
    await mountEdit()
    expect(getApi).toHaveBeenCalledWith('purchase', '5')
  })

  it('renders the header and form once loaded', async () => {
    const wrapper = await mountEdit()
    expect(stateOf(wrapper).loading).toBe(false)
    const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
    expect(header.props('title')).toBe('edit_purchase_order')
    expect(header.props('backLink')).toEqual({ name: 'purchase.view', params: { id: 12 } })
    expect(wrapper.findComponent({ name: 'PurchaseForm' }).props('defaultValue')).toEqual(loaded)
  })

  it('renders the update and cancel actions', async () => {
    const wrapper = await mountEdit()
    expect(wrapper.find('button').text()).toBe('update')
    const cancel = wrapper.findComponent({ name: 'FlotoLink' })
    expect(cancel.text()).toBe('cancel')
    expect(cancel.props('to')).toEqual({ name: 'purchase.view', params: { id: 12 } })
  })

  it('keeps existing signing authorities untouched', async () => {
    const wrapper = await mountEdit()
    expect(stateOf(wrapper).defaultPurchase.signingAuthorities).toEqual(loaded.signingAuthorities)
  })

  it('seeds one blank signing authority when the purchase has none', async () => {
    const wrapper = await mountEdit({ id: 12, name: 'PO-012', signingAuthorities: [] })
    expect(stateOf(wrapper).defaultPurchase.signingAuthorities).toEqual([
      { guid: 'edit-guid-456', signingPlace: '', signingAuthority: '' },
    ])
  })

  it('seeds one blank signing authority when the field is absent', async () => {
    const wrapper = await mountEdit({ id: 12, name: 'PO-012' })
    expect(stateOf(wrapper).defaultPurchase.signingAuthorities).toEqual([
      { guid: 'edit-guid-456', signingPlace: '', signingAuthority: '' },
    ])
  })

  it('redirects to 404 when the purchase cannot be loaded', async () => {
    const { getApi } = await import('../../purchase-api')
    getApi.mockRejectedValueOnce(new Error('missing'))
    shallowMount(EditView, { global: { stubs } })
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('submits the child form when the update button is clicked', async () => {
    const wrapper = await mountEdit()
    await wrapper.find('button').trigger('click')
    expect(formSubmit).toHaveBeenCalledTimes(1)
  })

  it('updates the purchase and navigates back to its detail page', async () => {
    const { updateApi } = await import('../../purchase-api')
    updateApi.mockResolvedValueOnce({ id: 12 })
    const wrapper = await mountEdit()
    await wrapper.findComponent({ name: 'PurchaseForm' }).vm.$emit('submit', { id: 12, name: 'x' })
    expect(updateApi).toHaveBeenCalledWith({ id: 12, name: 'x' })
    expect(stateOf(wrapper).processing).toBe(true)
    await flushPromises()
    expect(mockPush).toHaveBeenCalledWith({ name: 'purchase.view', params: { id: 12 } })
    expect(stateOf(wrapper).processing).toBe(false)
  })

  it('clears the processing flag when the update fails', async () => {
    const { updateApi } = await import('../../purchase-api')
    updateApi.mockRejectedValueOnce(new Error('nope'))
    const wrapper = await mountEdit()
    await expect(stateOf(wrapper).handleFormSubmitted({ id: 12 })).rejects.toThrow('nope')
    expect(stateOf(wrapper).processing).toBe(false)
  })
})
