/**
 * Test type: Component
 * Covers: components/detail/managed-assets.vue — fetches asset list when ids provided
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ resolve: vi.fn(() => ({ href: '/asset/1' })) })),
}))

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: {
      getModuleRoute: vi.fn(() => ({ name: 'asset.view', params: { id: 1 } })),
    },
  })
  return { useModulesStore }
})

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ _flat: true, q })),
  buildRelationalQualificationStructure: vi.fn((field, op, value) => ({ field, op, value })),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({
    items: [{ id: 1, name: 'A', displayName: 'AssetA' }],
    total: 1,
  }),
}))

import ManagedAssets from '../../detail/managed-assets.vue'
import { searchAssetsApi } from '@/modules/asset/asset-api'

describe('ManagedAssets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(ManagedAssets, { props: { managedAssets: [], ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('does not fetch when managedAssets is empty', async () => {
    createWrapper({ managedAssets: [] })
    await new Promise((r) => setTimeout(r, 0))
    expect(searchAssetsApi).not.toHaveBeenCalled()
  })

  it('fetches assets when managedAssets has ids', async () => {
    createWrapper({ managedAssets: [1, 2] })
    await new Promise((r) => setTimeout(r, 0))
    expect(searchAssetsApi).toHaveBeenCalled()
  })

  it('getAssetCiName returns "name displayName" when match found', async () => {
    const wrapper = createWrapper({ managedAssets: [1] })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.getAssetCiName(1)).toBe('A AssetA')
  })

  it('getAssetCiName returns " " when match not found', async () => {
    const wrapper = createWrapper({ managedAssets: [1] })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.getAssetCiName(999)).toBe(' ')
  })

  it('getAssetLink returns the resolved href', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.getAssetLink(1)).toBe('/asset/1')
  })
})
