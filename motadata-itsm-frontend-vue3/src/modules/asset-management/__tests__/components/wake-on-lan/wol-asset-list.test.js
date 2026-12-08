import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'route' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'uuid-1') }))
vi.mock('@/data/form', () => ({ getOperatorMaps: vi.fn(() => ({ listCaseInsensitive: [] })) }))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn((m, q) => q),
}))
vi.mock('@/modules/asset-management/components/wake-on-lan/../../api/wake-on-lan-api.js', () => ({
  getComputersApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import WolAssetList from '@/modules/asset-management/components/wake-on-lan/wol-asset-list.vue'

describe('WolAssetList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(WolAssetList, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('moduleName defaults to asset_hardware', () => {
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('tableColumns includes name column', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
  })

  it('stickActionFor and unStickActionFor manage actionSticked', () => {
    wrapper.vm.stickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked).toContain(5)
    wrapper.vm.unStickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked).not.toContain(5)
  })
})
