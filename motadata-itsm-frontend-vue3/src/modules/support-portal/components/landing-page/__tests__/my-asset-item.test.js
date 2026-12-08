import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [{ id: 1, key: 1, systemName: 'Laptop' }] },
  }),
}))

vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [{ id: 2, key: 2, systemName: 'Server' }] },
  }),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn((list, id) => list.find((i) => i.id === id) || null),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MyAssetItem from '../my-asset-item.vue'

const stubs = {
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MTooltip: { name: 'MTooltip', template: '<div><slot /><slot name="trigger" /></div>' },
  AssetTypeIcon: true,
  ResourceListTitle: true,
}

function mountAssetItem(propsData = {}) {
  return shallowMount(MyAssetItem, {
    props: {
      item: { id: 1, assetTypeId: 1, name: 'Test Asset', displayName: 'Asset #1' },
      cardWidth: '33%',
      moduleName: 'asset',
      ...propsData,
    },
    global: { stubs },
  })
}

describe('MyAssetItem', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountAssetItem()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is MyAssetItem', () => {
    const wrapper = mountAssetItem()
    expect(wrapper.vm.$options.name).toBe('MyAssetItem')
  })

  it('renders with CMDB module name', () => {
    const wrapper = mountAssetItem({
      item: { id: 2, ciTypeId: 2, ciName: 'Server01', ciDisplayName: 'Server #1' },
      moduleName: 'cmdb',
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('itemType returns ciType object when moduleName is cmdb and ciTypeId is set', () => {
    const wrapper = mountAssetItem({
      item: { id: 2, ciTypeId: 2, ciName: 'Server01', ciDisplayName: 'Server #1' },
      moduleName: 'cmdb',
    })
    expect(wrapper.vm.itemType).toEqual({ id: 2, key: 2, systemName: 'Server' })
  })

  it('itemType returns assetType object when moduleName is asset and assetTypeId is set', () => {
    const wrapper = mountAssetItem({
      item: { id: 1, assetTypeId: 1, name: 'Asset', displayName: 'Asset #1' },
      moduleName: 'asset',
    })
    expect(wrapper.vm.itemType).toEqual({ id: 1, key: 1, systemName: 'Laptop' })
  })

  it('itemType returns empty object when no matching type found', () => {
    const wrapper = mountAssetItem({
      item: { id: 9, assetTypeId: 999 },
      moduleName: 'asset',
    })
    expect(wrapper.vm.itemType).toEqual({})
  })

  it('itemType returns empty object for unknown moduleName', () => {
    const wrapper = mountAssetItem({
      item: { id: 3 },
      moduleName: 'unknown',
    })
    expect(wrapper.vm.itemType).toEqual({})
  })

  it('accepts default cardWidth of 33%', () => {
    const wrapper = mountAssetItem()
    expect(wrapper.vm.$props.cardWidth).toBe('33%')
  })

  it('accepts custom cardWidth', () => {
    const wrapper = mountAssetItem({ cardWidth: '50%' })
    expect(wrapper.vm.$props.cardWidth).toBe('50%')
  })

  it('accepts default moduleName of asset', () => {
    const wrapper = mountAssetItem()
    expect(wrapper.vm.$props.moduleName).toBe('asset')
  })
})
