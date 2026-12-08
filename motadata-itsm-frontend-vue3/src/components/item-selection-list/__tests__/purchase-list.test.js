import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockSearchPurchasesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/purchase/purchase-api', () => ({
  searchPurchasesApi: (...args) => mockSearchPurchasesApi(...args),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: vi.fn() }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

const mockGetVendorCatalogsApi = vi.fn().mockResolvedValue({ items: [] })

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: (...args) => mockGetVendorCatalogsApi(...args),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))

import PurchaseList from '../purchase-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: [
    'asTable',
    'scrollable',
    'moduleName',
    'immediate',
    'fetchFn',
    'columns',
    'selectable',
    'usePadding',
  ],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(PurchaseList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('PurchaseList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct props defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('moduleName')).toBe('purchase')
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual([])
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('tableColumns includes base columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('subject')
    expect(keys).toContain('orderNumber')
    expect(keys).toContain('status')
    expect(keys).toContain('vendorId')
    expect(keys).toContain('requiredByTime')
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

  it('fetchTicketFn returns empty when searchable and no search selected', async () => {
    const wrapper = mountComp({ searchable: true })
    const state = wrapper.vm.$.setupState
    const result = await state.fetchTicketFn(10, 0)
    expect(result.items).toHaveLength(0)
    expect(mockSearchPurchasesApi).not.toHaveBeenCalled()
  })

  it('fetchTicketFn calls searchPurchasesApi when no fetchFn', async () => {
    const wrapper = mountComp({ searchable: false })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchPurchasesApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchPurchasesApi).not.toHaveBeenCalled()
  })

  describe('search bar criteria (Bug 48885)', () => {
    const nameQual = { paramName: 'name', operator: { value: 'contains' }, value: 'aaa' }

    // Mirrors _base-search-bar.vue, which emits `change` before `update:modelValue`.
    const FlotoSearchBarStub = {
      name: 'FlotoSearchBar',
      props: ['modelValue', 'value'],
      emits: ['change', 'update:modelValue'],
      template: '<div class="search-bar-stub" />',
      methods: {
        apply(criteria) {
          this.$emit('change', criteria)
          this.$emit('update:modelValue', criteria)
        },
      },
    }

    const FlotoSearchSelectorStub = {
      name: 'FlotoSearchSelector',
      emits: ['change'],
      template: '<div />',
    }

    const mountSearchable = (props = {}) =>
      mount(PurchaseList, {
        props: { searchable: true, ...props },
        global: {
          stubs: {
            FlotoCrudContainer: FlotoCrudContainerStub,
            FlotoSearchBar: FlotoSearchBarStub,
            FlotoSearchSelector: FlotoSearchSelectorStub,
          },
        },
      })

    const applyNameFilter = async (wrapper) => {
      wrapper
        .findComponent({ name: 'FlotoSearchSelector' })
        .vm.$emit('change', { systemName: 'all', qualifications: [] })
      wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.apply({ quals: [nameQual] })
      await wrapper.vm.$nextTick()
    }

    it('sends the applied Name contains filter to searchPurchasesApi', async () => {
      const wrapper = mountSearchable()
      await applyNameFilter(wrapper)

      await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
      expect(mockSearchPurchasesApi).toHaveBeenCalledWith({ quals: [nameQual] }, 10, 0)
    })

    it('passes the applied criteria back to the search bar via value', async () => {
      const wrapper = mountSearchable()
      await applyNameFilter(wrapper)
      expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).props('value')).toEqual({
        quals: [nameQual],
      })
    })

    it('sends the filter to a custom fetchFn (Add Relations) alongside excluded ids', async () => {
      const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
      const wrapper = mountSearchable({ fetchFn: customFn, excludeItemsById: [5] })
      await applyNameFilter(wrapper)

      await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
      const [moduleName, criterias] = customFn.mock.calls[0]
      expect(moduleName).toBe('purchase')
      expect(criterias.quals[0]).toEqual(nameQual)
      expect(criterias.quals[1]).toMatchObject({ paramName: 'id', value: [5] })
      expect(wrapper.vm.$.setupState.searchCriteria.quals).toHaveLength(1)
    })
  })

  it('vendorName returns formatted name when vendor found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.vendorList = [{ id: 5, name: 'VND-001', displayName: 'Acme Corp' }]
    const result = state.vendorName({ vendorId: 5 })
    expect(result).toBe('VND-001: Acme Corp')
  })

  it('vendorName returns --- when vendor not found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.vendorList = []
    const result = state.vendorName({ vendorId: 999 })
    expect(result).toBe('---')
  })

  it('vendorName returns --- when no vendorId', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.vendorName({})
    expect(result).toBe('---')
  })

  it('stickActionFor adds item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 3 })
    expect(state.actionSticked).toContain(3)
  })

  it('unStickActionFor removes item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [3, 4]
    state.unStickActionFor({ id: 3 })
    expect(state.actionSticked).not.toContain(3)
    expect(state.actionSticked).toContain(4)
  })
})
