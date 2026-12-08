import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@/state/page', () => ({
  usePageMethods: () => ({ fetchPage: vi.fn() }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

const mockSearchContractsApi = vi.fn().mockResolvedValue({
  items: [{ id: 1, vendorId: 100 }],
  total: 1,
})

vi.mock('@/modules/contracts/contracts-api', () => ({
  searchContractsApi: (...args) => mockSearchContractsApi(...args),
}))

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi
    .fn()
    .mockResolvedValue({ items: [{ id: 100, name: 'Vendor', displayName: 'V1' }] }),
}))

vi.mock('@/components/data-picker/contract-type-picker.vue', () => ({
  default: { name: 'ContractTypePicker', template: '<div />' },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/components/data-picker/contract-status-picker.vue', () => ({
  default: { name: 'ContractStatusPicker', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { CONTRACT: 'contract' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => val),
}))

import ContractList from '../contract-list.vue'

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
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot name="no-data" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(ContractList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        ContractTypePicker: { template: '<div />' },
        ContractStatusPicker: { template: '<div />' },
        ResourceListTitle: { template: '<div />' },
        DetailEmptyState: {
          name: 'DetailEmptyState',
          props: ['icon', 'title', 'subtitle'],
          template: '<div class="detail-empty-state" />',
        },
      },
    },
  })

describe('ContractList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual(['renewalDate'])
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('tableColumns includes core columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('displayName')
    expect(keys).toContain('contractTypeId')
    expect(keys).toContain('contractStatus')
    expect(keys).toContain('contractNumber')
    expect(keys).toContain('activationStartTime')
    expect(keys).toContain('activationEndTime')
  })

  it('tableColumns hides renewalDate by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('renewalDate')
  })

  it('tableColumns shows renewalDate when not hidden', () => {
    const wrapper = mountComp({ hiddenColumns: [] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('renewalDate')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('fetchTicketFn calls searchContractsApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchContractsApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchContractsApi).not.toHaveBeenCalled()
  })

  it('vendorName returns formatted name when vendor found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.vendorList = [{ id: 100, name: 'VendorCo', displayName: 'V1' }]
    expect(state.vendorName({ vendorId: 100 })).toBe('VendorCo: V1')
  })

  it('vendorName returns --- when vendor not found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.vendorList = []
    expect(state.vendorName({ vendorId: 999 })).toBe('---')
  })

  it('vendorName returns --- when no vendorId', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.vendorName({})).toBe('---')
  })

  it('stickActionFor adds item id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 3 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(3)
  })

  it('unStickActionFor removes item id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [3, 4]
    state.unStickActionFor({ id: 3 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(3)
    expect(state.actionSticked).toContain(4)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })

  // Opt-in: only a detail tab that passes a title gets the illustrated empty
  // state; the relation pickers keep the crud container's inline default.
  describe('illustrated empty state', () => {
    const emptyState = (wrapper) => wrapper.findComponent({ name: 'DetailEmptyState' })

    it('leaves the container default in place when no title is passed', () => {
      expect(emptyState(mountComp()).exists()).toBe(false)
    })

    it('renders the illustrated empty state once a title is passed', () => {
      const wrapper = mountComp({
        emptyTitle: 'no_contracts',
        emptySubtitle: 'no_contracts_subtitle',
      })
      const state = emptyState(wrapper)
      expect(state.exists()).toBe(true)
      expect(state.props('title')).toBe('no_contracts')
      expect(state.props('subtitle')).toBe('no_contracts_subtitle')
      expect(state.props('icon')).toBe('handshake')
    })

    it('lets the caller override the illustration', () => {
      const wrapper = mountComp({ emptyTitle: 'no_contracts', emptyIcon: 'lucide-file-text' })
      expect(emptyState(wrapper).props('icon')).toBe('lucide-file-text')
    })
  })
})
