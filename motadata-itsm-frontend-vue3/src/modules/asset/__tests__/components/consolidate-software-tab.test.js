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

vi.mock('@/constants', () => ({
  default: { ASSET_SOFTWARE: 'asset_software' },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: {
      searchable: { type: Boolean, default: false },
      cardHiddenColumns: { type: Array, default: () => [] },
      compactToolbar: { type: Boolean, default: false },
      moduleName: { type: String, default: '' },
      disabled: { type: Boolean, default: false },
    },
    template:
      '<div><slot name="search-selector" /><slot name="no-data" /><slot name="action" /></div>',
  },
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn(() => ({})),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/detail-empty-state/detail-empty-state.vue', () => ({
  default: { name: 'DetailEmptyState', props: ['icon', 'title', 'subtitle'], template: '<div />' },
}))

import ConsolidateSoftwareTab from '../../components/consolidate-software-tab.vue'

describe('ConsolidateSoftwareTab', () => {
  const defaultProps = {
    resourceId: 1,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ConsolidateSoftwareTab, {
      props: { ...defaultProps, ...overrides },
      // Opt AssetSelectionList out of VTU's automatic shallow-stubbing so its
      // slots (no-data, action) render through the vi.mock above and its
      // declared props are inspectable via .props().
      global: { stubs: { AssetSelectionList: false } },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AssetSelectionList', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.exists()).toBe(true)
  })

  it('accepts resourceId prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('passes disabled to AssetSelectionList', () => {
    const wrapper = wrap({ disabled: true })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('disabled')).toBe(true)
  })

  it('passes has-actions as false when disabled', () => {
    const wrapper = wrap({ disabled: true })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.attributes('has-actions')).toBe('false')
  })

  // ── Function coverage tests ──

  it('fetchAssetFn calls searchAssetsApi with correct criteria', async () => {
    const { searchAssetsApi } = await import('@/modules/asset/asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const criterias = { quals: [] }
    await state.fetchAssetFn('asset_software', criterias, 10, 0)
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_software', criterias, 10, 0)
    expect(criterias.quals.length).toBeGreaterThan(0)
  })

  it('handleUnconsolidate calls updateApi and refreshes list', async () => {
    const { updateApi } = await import('@/modules/asset/asset-api')
    updateApi.mockResolvedValue({})
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockRefresh = vi.fn()
    state.list = { refresh: mockRefresh }
    await state.handleUnconsolidate({ id: 5, type: 'software' })
    expect(updateApi).toHaveBeenCalledWith('asset_software', {
      id: 5,
      parentAssetId: 0,
      type: 'software',
    })
  })

  it('handleUnconsolidate refreshes the list after the update resolves', async () => {
    const { updateApi } = await import('@/modules/asset/asset-api')
    updateApi.mockResolvedValue({})
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockRefresh = vi.fn()
    state.list = { refresh: mockRefresh }
    await state.handleUnconsolidate({ id: 5, type: 'software' })
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('makes the list searchable', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('searchable')).toBe(true)
  })

  it('hides the createdTime column on the consolidated software card', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('cardHiddenColumns')).toEqual(['createdTime'])
  })

  it('renders a DetailEmptyState via the no-data slot', () => {
    const wrapper = wrap()
    const emptyState = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(emptyState.exists()).toBe(true)
    expect(emptyState.props('icon')).toBe('software-asset')
  })

  it('builds fetch criteria scoped to the parent asset resource id', async () => {
    const { searchAssetsApi } = await import('@/modules/asset/asset-api')
    const { transformSearchCriteriaForServer } = await import('@/data/search')
    transformSearchCriteriaForServer.mockReturnValue({ paramName: 'parentAssetId', value: 9 })
    const wrapper = wrap({ resourceId: 9 })
    const state = wrapper.vm.$.setupState
    const criterias = { quals: [] }
    await state.fetchAssetFn('asset_software', criterias, 10, 0)
    expect(transformSearchCriteriaForServer).toHaveBeenCalledWith(
      'asset_software',
      expect.objectContaining({
        paramName: 'parentAssetId',
        value: 9,
        operator: { value: 'equal' },
        valueType: 'long',
        paramType: 'db',
      })
    )
    expect(criterias.quals).toEqual([{ paramName: 'parentAssetId', value: 9 }])
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_software', criterias, 10, 0)
  })
})
