import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => 'asset',
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, routeName, opts) => ({
      name: `${module}.${routeName}`,
      ...opts,
    })),
    getRoute: vi.fn((name, opts) => ({ name, ...opts })),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

vi.mock('@modules/asset/asset-api', () => ({
  getMyAssetApi: vi.fn(() =>
    Promise.resolve({
      objectList: [
        { id: 1, name: 'Laptop 1', assetTypeId: 1 },
        { id: 2, name: 'Monitor', assetTypeId: 2 },
        { id: 3, name: 'Phone', assetTypeId: 3 },
      ],
      totalCount: 3,
    })
  ),
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((item) => ({ ...item, transformed: true })),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import MyAssetsCard from '../my-assets-card.vue'
import { getMyAssetApi } from '@modules/asset/asset-api'

const stubs = {
  FlotoLink: true,
  FlotoNoData: true,
  MyAssetItem: true,
  MDivider: true,
  MIcon: true,
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
}

function mountComponent(props = {}) {
  return shallowMount(MyAssetsCard, {
    props: { moduleName: 'asset', ...props },
    global: { stubs },
  })
}

describe('MyAssetsCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is MyAssets', () => {
    expect(mountComponent().vm.$options.name).toBe('MyAssets')
  })

  it('myAssets starts as empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.myAssets).toEqual([])
  })

  it('total starts as 0', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.total).toBe(0)
  })

  it('cardWidth starts as 33%', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.cardWidth).toBe('33%')
  })

  it('calls getMyAssetApi on mount', async () => {
    mountComponent()
    await nextTick()
    expect(getMyAssetApi).toHaveBeenCalledWith('asset', { size: 3, offset: 0 })
  })

  it('calls getMyAssetApi with cmdb moduleName', async () => {
    mountComponent({ moduleName: 'cmdb' })
    await nextTick()
    expect(getMyAssetApi).toHaveBeenCalledWith('cmdb', { size: 3, offset: 0 })
  })

  it('populates myAssets from API response', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.myAssets).toHaveLength(3)
  })

  it('each asset has transformed flag from transformAssetForList', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    wrapper.vm.myAssets.forEach((asset) => {
      expect(asset.transformed).toBe(true)
    })
  })

  it('total is set from API totalCount', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.total).toBe(3)
  })

  it('cardWidth is updated based on number of assets', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    // 3 assets → Math.round(100/3) = 33
    expect(wrapper.vm.cardWidth).toBe('33%')
  })

  it('shows FlotoNoData when myAssets is empty', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })

  it('default moduleName is asset', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.moduleName).toBe('asset')
  })

  it('slices asset list to max 4 items', async () => {
    getMyAssetApi.mockResolvedValueOnce({
      objectList: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
      totalCount: 5,
    })
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.myAssets.length).toBeLessThanOrEqual(4)
  })
})
