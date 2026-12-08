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

vi.mock('../../components/propery-component-list/propery-component-list-container.vue', () => ({
  default: { name: 'PropertyComponentListContainer', template: '<div />' },
}))

vi.mock('@modules/asset/asset-api', () => ({
  searchNutanixAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

import RelatedClustersContainer from '../../components/related-clusters/related-clusters-container.vue'

describe('RelatedClustersContainer', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, name: 'Test' },
    assetConfigInfo: {},
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(RelatedClustersContainer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('RelatedClustersContainer')
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('renders PropertyComponentListContainer', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'PropertyComponentListContainer' })
    expect(list.exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('initializes type as clusters_tab', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.type).toBe('clusters_tab')
  })

  // ── Function coverage tests ──

  it('fetchData calls searchNutanixAssetsApi with correct args', async () => {
    const { searchNutanixAssetsApi } = await import('@modules/asset/asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchData({}, 10, 0)
    expect(searchNutanixAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      null,
      1,
      10,
      0,
      undefined,
      { related_entities_tab: 'clusters_tab' }
    )
  })
})
