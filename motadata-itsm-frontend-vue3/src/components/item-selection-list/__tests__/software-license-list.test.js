import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { getProductCatalogsApi } from '@/modules/asset-management/api/product-catalog-api'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    SOFTWARE_LICENSE: 'software-license',
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

const mockSearchByQualApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/software-license/software-license-api', () => ({
  searchByQualApi: (...args) => mockSearchByQualApi(...args),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({ type: 'relational' })),
}))

vi.mock('@/modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/components/data-picker/software-license-type-picker.vue', () => ({
  default: { name: 'SoftwareLicenseTypePicker', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))

import SoftwareLicenseList from '../software-license-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'immediate', 'fetchFn', 'columns', 'selectable'],
  template: '<div><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(SoftwareLicenseList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('SoftwareLicenseList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct props defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('moduleName')).toBe('software-license')
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual(['renewalDate'])
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('tableColumns includes base columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('productId')
    expect(keys).toContain('licenceTypeId')
    expect(keys).toContain('purchaseCount')
    expect(keys).toContain('allocationCount')
    expect(keys).toContain('totalInstallation')
    expect(keys).toContain('expiryDate')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('fetchTicketFn calls searchByQualApi when no fetchFn provided', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchByQualApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchByQualApi).not.toHaveBeenCalled()
  })

  it('productName returns formatted name when product found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.productList = [{ id: 10, name: 'PRD-001', displayName: 'Test Product' }]
    const result = state.productName({ productId: 10 })
    expect(result).toBe('PRD-001 Test Product')
  })

  it('productName returns --- when product not found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.productList = []
    const result = state.productName({ productId: 999 })
    expect(result).toBe('---')
  })

  it('productName returns --- when no productId', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.productName({})
    expect(result).toBe('---')
  })

  it('stickActionFor adds item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 1 })
    expect(state.actionSticked).toContain(1)
  })

  it('unStickActionFor removes item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [1, 2]
    state.unStickActionFor({ id: 1 })
    expect(state.actionSticked).not.toContain(1)
    expect(state.actionSticked).toContain(2)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })
})

describe('SoftwareLicenseList slots and fetch', () => {
  const item = {
    id: 3,
    name: 'LIC-3',
    displayName: 'Office',
    productId: 10,
    licenceTypeId: 1,
    expiryDate: 5,
  }
  const AllSlotsCrud = {
    name: 'FlotoCrudContainer',
    render() {
      const row = this.$attrs['data-item'] || item
      return h(
        'div',
        Object.keys(this.$slots).map((n) =>
          h('section', { class: `slot-${n}` }, this.$slots[n]({ item: row, items: [row] }))
        )
      )
    },
    methods: { refresh() {} },
  }
  const mountAll = (props = {}, slots = {}, attrs = {}) =>
    mount(SoftwareLicenseList, {
      props,
      attrs,
      slots,
      global: { stubs: { FlotoCrudContainer: AllSlotsCrud } },
    })

  it('renders cells and formats expiry date', () => {
    const wrapper = mountAll({ hasActions: true })
    expect(wrapper.find('.slot-displayName').text()).toBe('Office')
    expect(wrapper.find('.slot-productId').text()).toBe('---')
    expect(wrapper.find('.slot-expiryDate').text()).toBe('5')
    expect(wrapper.findComponent({ name: 'SoftwareLicenseTypePicker' }).exists()).toBe(true)
  })

  it('shows --- when there is no expiry date', () => {
    const wrapper = mountAll({}, {}, { 'data-item': { id: 1, name: 'x' } })
    expect(wrapper.find('.slot-expiryDate').text()).toBe('---')
  })

  it('action slot toggles sticky class via callbacks', async () => {
    let sp
    const wrapper = mountAll({ hoverableActions: true }, { action: (p) => ((sp = p), 'a') })
    expect(wrapper.find('.slot-actions td').classes()).toContain('hover-action-container')
    sp.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.slot-actions td').classes()).toContain('sticky-action')
    sp.unstickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.slot-actions td').classes()).not.toContain('sticky-action')
  })

  it('builds exclusion and software asset qualifications', async () => {
    const wrapper = mountAll({ excludeItemsById: [1], softwareAssetId: 9 })
    await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
    const criteria = mockSearchByQualApi.mock.calls[0][0]
    expect(criteria.type).toBe('BatchQualificationRest')
    expect(criteria.quals).toHaveLength(2)
  })

  it('loads products for returned items from the default api', async () => {
    mockSearchByQualApi.mockResolvedValueOnce({ items: [{ productId: 10 }], total: 1 })
    getProductCatalogsApi.mockResolvedValueOnce({
      items: [{ id: 10, name: 'P', displayName: 'D' }],
    })
    const wrapper = mountAll()
    await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
    await flushPromises()
    expect(getProductCatalogsApi).toHaveBeenCalledWith({ ids: [10] })
    expect(wrapper.find('.slot-productId').text()).toBe('P D')
  })

  it('loads products for returned items from a custom fetchFn', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [{ productId: 4 }], total: 1 })
    const wrapper = mountAll({ fetchFn, softwareAssetId: [1, 2] })
    await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
    expect(getProductCatalogsApi).toHaveBeenCalledWith({ ids: [4] })
  })

  it('refresh delegates to the list', () => {
    const wrapper = mountAll()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.list = { refresh }
    wrapper.vm.$.exposed.refresh()
    expect(refresh).toHaveBeenCalled()
  })
})
