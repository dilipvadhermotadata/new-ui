import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@components/paginated-crud.vue', () => ({
  default: {
    name: 'PaginatedCrud',
    props: ['asTable', 'prependNewItem', 'scrollable', 'fetchFn', 'columns', 'showNoData'],
    template: '<div><slot name="add-controls" /><slot name="form" /></div>',
  },
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: { value: { attachmentPassword: 'test' } },
  }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: vi.fn((val) => `$${val}`),
  }),
}))

const mockGetDepInfo = vi.fn().mockResolvedValue({ id: 1, depreciationDerivation: 'product_level' })
const mockDepTable = vi.fn().mockResolvedValue([])
const mockDownload = vi.fn().mockResolvedValue({})

vi.mock('../../asset-api', () => ({
  getAssetDepreciationInfoApi: (...args) => mockGetDepInfo(...args),
  assetDepreciationTableApi: (...args) => mockDepTable(...args),
  downloadDepreciationApi: (...args) => mockDownload(...args),
}))

vi.mock('../../components/financial/asset-depreciation-details.vue', () => ({
  default: {
    name: 'AssetDepreciationDetails',
    props: ['assetDepreciationInfo', 'costInfo'],
    template: '<div />',
  },
}))

vi.mock('../../components/financial/asset-depreciation-drawer.vue', () => ({
  default: {
    name: 'AssetDepreciationDrawer',
    props: ['moduleName', 'resource', 'resourceId', 'defaultData', 'useIcon'],
    template: '<div />',
  },
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `encrypted-${val}`),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, criterias) => criterias),
}))

import DepreciationDetailsTab from '../../components/financial/depreciation-details-tab.vue'

describe('DepreciationDetailsTab', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset', archived: false, acquitionTime: 123456 },
    moduleName: 'asset_hardware',
    costInfo: { purchaseAmount: 500 },
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(DepreciationDetailsTab, {
      props: { ...defaultProps, ...overrides },
      global: {
        mocks: {
          $t: (k) => k,
          $tc: (k) => k,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(DepreciationDetailsTab.name).toBe('DepreciationDetailsTab')
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
  })

  it('renders AssetDepreciationDetails', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'AssetDepreciationDetails' }).exists()).toBe(true)
  })

  it('calls getAssetDepreciationInfo on mount', () => {
    wrap()
    expect(mockGetDepInfo).toHaveBeenCalled()
  })

  it('initialises filterType as month', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.filterType).toBe('month')
  })

  it('initialises showDownloadButton as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.showDownloadButton).toBe(false)
  })

  it('computes tableColumns with expected keys', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'depreciationDate',
      'amount',
      'accumulatedAmount',
      'bookValue',
      'remainingLife',
    ])
  })

  it('filterOptions has month and year entries', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.filterOptions).toHaveLength(2)
    expect(state.filterOptions[0].key).toBe('month')
    expect(state.filterOptions[1].key).toBe('year')
  })

  it('handleFilterChange updates filterType', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleFilterChange({ key: 'year' })
    expect(state.filterType).toBe('year')
  })

  it('fetchFnTableList calls assetDepreciationTableApi', async () => {
    const wrapper = wrap({ moduleName: 'asset_hardware', resourceId: 10 })
    const state = wrapper.vm.$.setupState
    await state.fetchFnTableList(10, 0)
    expect(mockDepTable).toHaveBeenCalledWith('asset_hardware', 10, {
      scheduleType: 'month',
      archived: false,
    })
  })

  it('renders AssetDepreciationDrawer when not disabled', () => {
    const wrapper = wrap({ disabled: false })
    expect(wrapper.findComponent({ name: 'AssetDepreciationDrawer' }).exists()).toBe(true)
  })

  it('does not render AssetDepreciationDrawer when disabled', () => {
    const wrapper = wrap({ disabled: true })
    expect(wrapper.findComponent({ name: 'AssetDepreciationDrawer' }).exists()).toBe(false)
  })

  it('fetchFnTableList sets showDownloadButton to true when data is non-empty', async () => {
    mockDepTable.mockResolvedValueOnce([{ id: 1 }])
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchFnTableList(10, 0)
    expect(state.showDownloadButton).toBe(true)
  })

  it('fetchFnTableList sets showDownloadButton to false when data is empty', async () => {
    mockDepTable.mockResolvedValueOnce([])
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchFnTableList(10, 0)
    expect(state.showDownloadButton).toBe(false)
  })

  it('handleFilterChange increments renderCount', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const before = state.renderCount
    state.handleFilterChange({ key: 'year' })
    await wrapper.vm.$nextTick()
    expect(state.renderCount).toBe(before + 1)
  })

  it('refresh calls getAssetDepreciationInfo and increments renderCount', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    mockGetDepInfo.mockClear()
    const before = state.renderCount
    state.refresh()
    expect(mockGetDepInfo).toHaveBeenCalled()
    await wrapper.vm.$nextTick()
    expect(state.renderCount).toBe(before + 1)
  })

  it('getAvailableAttachmentPassword returns encrypted protectedPassword when provided', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      protectedPassword: 'myPass',
      enabled: true,
    })
    expect(result).toBe('encrypted-myPass')
  })

  it('getAvailableAttachmentPassword returns empty string when enabled is false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      protectedPassword: 'myPass',
      enabled: false,
    })
    expect(result).toBe('')
  })

  it('handleDownloadAssetDepreciationDetails calls downloadDepreciationApi', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.handleDownloadAssetDepreciationDetails({
      exportFormat: 'pdf',
      enabled: false,
      protectedPassword: '',
    })
    expect(mockDownload).toHaveBeenCalled()
  })

  it('defaultSelectedColumns returns all table column keys', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.defaultSelectedColumns).toEqual([
      'depreciationDate',
      'amount',
      'accumulatedAmount',
      'bookValue',
      'remainingLife',
    ])
  })

  it('tableColumns header changes with filterType', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleFilterChange({ key: 'year' })
    const firstCol = state.tableColumns[0]
    expect(firstCol.name).not.toContain('/')
  })

  it('exportModuleName initializes to asset_depreciation', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.exportModuleName).toBe('asset_depreciation')
  })
})

describe('DepreciationDetailsTab - filter change handler via emit', () => {
  it('covers handleFilterChange via direct call', async () => {
    const wrapper = shallowMount(DepreciationDetailsTab, {
      props: {
        resourceId: 1,
        resource: { id: 1 },
        moduleName: 'asset_hardware',
        costInfo: {},
      },
    })
    const state = wrapper.vm.$.setupState
    // MDropdown may not render when loading=true, call handler directly
    state.handleFilterChange({ key: 'quarter' })
    expect(state.filterType).toBe('quarter')
  })
})
