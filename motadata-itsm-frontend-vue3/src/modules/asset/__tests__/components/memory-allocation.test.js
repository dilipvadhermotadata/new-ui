import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: () => ({ href: '#' }) }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))

vi.mock('@/constants', () => ({
  default: { CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))

vi.mock('@modules/asset/asset-api', () => ({
  getVmDetailsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import MemoryAllocation from '../../components/property/memory-allocation.vue'

describe('MemoryAllocation', () => {
  const defaultProps = {
    resourceId: 1,
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(MemoryAllocation, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('MemoryAllocation')
  })

  it('renders the component with FlotoCrudContainer stub', () => {
    const wrapper = wrap()
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('has table columns defined', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBeGreaterThan(0)
  })

  it('has getVmDetails method', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.getVmDetails).toBe('function')
  })

  it('has getHref method', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.getHref).toBe('function')
  })

  it('getVmDetails calls getVmDetailsApi with asset type', async () => {
    const { getVmDetailsApi } = await import('@modules/asset/asset-api')
    const wrapper = wrap({ resourceId: 5, moduleName: 'asset_hardware' })
    const state = wrapper.vm.$.setupState
    await state.getVmDetails(10, 0)
    expect(getVmDetailsApi).toHaveBeenCalledWith(5, 10, 0, 'asset')
  })

  it('getVmDetails passes cmdb type when moduleName is cmdb', async () => {
    const { getVmDetailsApi } = await import('@modules/asset/asset-api')
    const wrapper = wrap({ resourceId: 5, moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    await state.getVmDetails(10, 0)
    expect(getVmDetailsApi).toHaveBeenCalledWith(5, 10, 0, 'cmdb')
  })

  it('getHref returns # for non-ci item', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const href = state.getHref({ id: 1 })
    expect(href).toBe('#')
  })

  it('getHref returns # for ci item', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const href = state.getHref({ id: 1, ci: true })
    expect(href).toBe('#')
  })

  it('tableColumns has 6 entries', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toHaveLength(6)
    expect(state.tableColumns[0].key).toBe('assetName')
  })
})
