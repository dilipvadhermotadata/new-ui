import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// Covers the asset sub-module permission matrix and the relation drawer
// wrapper; relation.test.js mounts both with one fixed permission set.

const allowed = vi.hoisted(() => ({ current: null }))
const searchAssets = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))
vi.mock('@/state/preference', async () => {
  const { ref } = await import('vue')
  allowed.current = ref(['asset.hardware_software_asset', 'asset.non_it_asset'])
  return { usePreferenceComputed: () => ({ myAllowedModules: allowed.current }) }
})
vi.mock('@/modules/asset/asset-api', () => ({ searchAssetsApi: searchAssets }))
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['selectable', 'searchable', 'moduleName', 'fetchFn', 'excludeItemsById'],
    emits: ['selection-change'],
    template: '<div class="asset-selection-list" />',
  },
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  default: {
    name: 'RelationContainer',
    props: ['moduleName', 'resourceId', 'allowedModules', 'excludedModules', 'disabled'],
    template: '<div class="relation-container" />',
  },
}))

import AssetSelectionContainer from '../asset-selection-container.vue'

const containerStubs = {
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MDivider: { name: 'MDivider', template: '<hr />' },
  FlotoFormItemReadOnly: {
    name: 'FlotoFormItemReadOnly',
    props: ['label'],
    template: '<div><span class="label">{{ label }}</span><slot /></div>',
  },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template: '<div class="module-picker" />',
  },
}

const mountContainer = (props = {}) =>
  mount(AssetSelectionContainer, {
    props: { sourceModuleName: 'request', ...props },
    global: { stubs: containerStubs },
  })

const st = (w) => w.vm.$.setupState
const optionKeys = (w) =>
  w
    .findComponent({ name: 'FlotoDropdownPicker' })
    .props('options')
    .map((o) => o.key)

beforeEach(() => {
  vi.clearAllMocks()
  allowed.current.value = ['asset.hardware_software_asset', 'asset.non_it_asset']
})

describe('AssetSelectionContainer — sub-module options', () => {
  it('offers hardware and software together', () => {
    expect(optionKeys(mountContainer())).toEqual(
      expect.arrayContaining(['asset_hardware', 'asset_software'])
    )
  })

  it('drops both when the hardware/software permission is missing', () => {
    allowed.current.value = ['asset.non_it_asset']
    expect(optionKeys(mountContainer())).toEqual(['asset_non_it'])
  })

  it('offers non-IT only with its own permission', () => {
    allowed.current.value = ['asset.hardware_software_asset']
    expect(optionKeys(mountContainer())).not.toContain('asset_non_it')
  })

  it('withholds consumables unless the caller supports them', () => {
    allowed.current.value = ['asset.consumable_asset']
    expect(optionKeys(mountContainer())).toEqual([])
  })

  it('offers consumables when both the permission and the support flag are set', () => {
    allowed.current.value = ['asset.consumable_asset']
    expect(optionKeys(mountContainer({ isConsumableAssetSupported: true }))).toEqual([
      'asset_consumable',
    ])
  })

  it('offers nothing without any asset permission', () => {
    allowed.current.value = []
    expect(optionKeys(mountContainer())).toEqual([])
  })

  it('tolerates an unresolved permission list', () => {
    allowed.current.value = null
    expect(optionKeys(mountContainer())).toEqual([])
  })

  it('labels the picker as the asset type', () => {
    expect(mountContainer().find('.module-picker').exists()).toBe(true)
    expect(mountContainer().text()).toContain('asset_type')
  })

  it('binds the picker to the active sub-module', async () => {
    const w = mountContainer()
    const picker = w.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('modelValue')).toBe('asset_hardware')
    await picker.vm.$emit('update:modelValue', 'asset_non_it')
    expect(st(w).assetModuleName).toBe('asset_non_it')
  })

  it('starts on hardware regardless of what is permitted', () => {
    allowed.current.value = []
    expect(st(mountContainer()).assetModuleName).toBe('asset_hardware')
  })
})

describe('AssetSelectionContainer — sub-module changes', () => {
  it('announces its starting sub-module before mount', () => {
    const w = mountContainer()
    expect(w.emitted('asset-sub-module-change')[0]).toEqual(['asset_hardware'])
  })

  it('clears the selection when the sub-module changes', async () => {
    const w = mountContainer()
    st(w).assetModuleName = 'asset_software'
    await nextTick()
    expect(w.emitted('selection-change').at(-1)).toEqual([[]])
    expect(w.emitted('asset-sub-module-change').at(-1)).toEqual(['asset_software'])
  })

  it('stays quiet when the sub-module is reassigned to the same value', async () => {
    const w = mountContainer()
    const before = w.emitted('asset-sub-module-change').length
    st(w).assetModuleName = 'asset_hardware'
    await nextTick()
    expect(w.emitted('asset-sub-module-change')).toHaveLength(before)
  })

  it('remounts the list so it refetches for the new sub-module', async () => {
    const w = mountContainer()
    const before = w.findComponent({ name: 'AssetSelectionList' }).props('moduleName')
    st(w).assetModuleName = 'asset_non_it'
    await nextTick()
    expect(before).toBe('asset_hardware')
    expect(w.findComponent({ name: 'AssetSelectionList' }).props('moduleName')).toBe('asset_non_it')
  })

  it('reports a selection along with the sub-module it came from', async () => {
    const w = mountContainer()
    await w.findComponent({ name: 'AssetSelectionList' }).vm.$emit('selection-change', [{ id: 1 }])
    expect(w.emitted('selection-change').at(-1)).toEqual([[{ id: 1 }]])
    expect(w.emitted('asset-sub-module-change').at(-1)).toEqual(['asset_hardware'])
  })

  it('hides the list when no sub-module is set', async () => {
    const w = mountContainer()
    st(w).assetModuleName = null
    await nextTick()
    expect(w.find('.asset-selection-list').exists()).toBe(false)
  })
})

describe('AssetSelectionContainer — fetching', () => {
  it('searches assets for the active sub-module by default', async () => {
    const w = mountContainer()
    await st(w).fetchAssetFn('ignored', { q: 1 }, 25, 50)
    expect(searchAssets).toHaveBeenCalledWith('asset_hardware', { q: 1 }, 25, 50)
  })

  it('follows the sub-module rather than the module it is handed', async () => {
    const w = mountContainer()
    st(w).assetModuleName = 'asset_software'
    await nextTick()
    await st(w).fetchAssetFn('asset_hardware', null, 10, 0)
    expect(searchAssets).toHaveBeenCalledWith('asset_software', null, 10, 0)
  })

  it('defers entirely to a fetcher supplied by the parent', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const w = mountContainer({ fetchFn })
    await st(w).fetchAssetFn('asset_hardware', null, 10, 0)
    expect(fetchFn).toHaveBeenCalledWith('asset_hardware', null, 10, 0)
    expect(searchAssets).not.toHaveBeenCalled()
  })

  it('hands the list its own fetcher', () => {
    const w = mountContainer()
    expect(w.findComponent({ name: 'AssetSelectionList' }).props('fetchFn')).toBe(
      st(w).fetchAssetFn
    )
  })

  it('passes the exclusion list straight through', () => {
    const w = mountContainer({ excludeItemsById: [3, 4] })
    expect(w.findComponent({ name: 'AssetSelectionList' }).props('excludeItemsById')).toEqual([
      3, 4,
    ])
  })
})
