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

import RelatedEntitiesContainer from '../../components/related-entities/related-entities-container.vue'

describe('RelatedEntitiesContainer', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, name: 'Test' },
    assetConfigInfo: { listOfRelatedEntities: ['virtual_machine', 'host_tab'] },
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(RelatedEntitiesContainer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('RelatedEntitiesContainer')
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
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

  it('initializes currentTab as virtual_machine', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('virtual_machine')
  })

  it('computes allTabs based on assetConfigInfo', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.allTabs.length).toBe(2)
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
      { related_entities_tab: 'virtual_machine' }
    )
  })

  it('fetchData uses currentTab value in API call', async () => {
    const { searchNutanixAssetsApi } = await import('@modules/asset/asset-api')
    searchNutanixAssetsApi.mockClear()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.currentTab = 'host_tab'
    await state.fetchData({}, 5, 0)
    expect(searchNutanixAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      null,
      1,
      5,
      0,
      undefined,
      { related_entities_tab: 'host_tab' }
    )
  })

  it('allTabs maps assetConfigInfo entity keys to tab objects', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const tabs = state.allTabs
    expect(tabs[0].type).toBeDefined()
    expect(tabs[0].label).toBeDefined()
  })

  it('falls back to the first exposed entity when virtual_machine is not configured', () => {
    const wrapper = wrap({ assetConfigInfo: { listOfRelatedEntities: ['storage_pool'] } })
    expect(wrapper.vm.$.setupState.currentTab).toBe('storage_pool')
    expect(
      wrapper.findComponent({ name: 'PropertyComponentListContainer' }).attributes('type')
    ).toBe('storage_pool')
  })
})

describe('RelatedEntitiesContainer - currentTab handler', () => {
  it('updates currentTab and the list type when CustomTabs emits update:modelValue', async () => {
    const wrapper = shallowMount(RelatedEntitiesContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, name: 'Test' },
        assetConfigInfo: { listOfRelatedEntities: ['virtual_machine', 'host_tab'] },
        moduleName: 'asset_hardware',
      },
    })
    expect(wrapper.findComponent({ name: 'MTab' }).exists()).toBe(false)
    await wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'host_tab')
    expect(wrapper.vm.$.setupState.currentTab).toBe('host_tab')
    expect(
      wrapper.findComponent({ name: 'PropertyComponentListContainer' }).attributes('type')
    ).toBe('host_tab')
  })
})
