import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: () => ({ href: '/test' }),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}_${JSON.stringify(p)}` : k) }),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
  },
}))

vi.mock('@modules/asset/asset-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 1, name: 'Asset 1', displayName: 'A001' }),
  searchSoftwareAssetsWithoutOSApi: vi.fn().mockResolvedValue({ items: [] }),
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@components/DropdownTrigger.vue', () => ({
  default: { name: 'DropdownTrigger', template: '<div />' },
}))

vi.mock('@components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetSelectionList', template: '<div />' },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: () => ({ name: 'test' }),
  }),
}))

import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'

describe('AssetPickerDrawer', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(AssetPickerDrawer, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('disabled')).toBe(false)
    expect(w.props('allowClear')).toBe(true)
    expect(w.props('clickable')).toBe(false)
    expect(w.props('asInput')).toBe(true)
    expect(w.props('showOnlyName')).toBe(false)
  })

  it('excludeItemsById returns modelValue in array', () => {
    const w = wrap({ modelValue: 42 })
    expect(w.vm.$.setupState.excludeItemsById).toEqual([42])
  })

  it('excludeItemsById returns empty array when no modelValue', () => {
    const w = wrap()
    expect(w.vm.$.setupState.excludeItemsById).toEqual([])
  })

  it('computedPlaceholder uses placeholder prop when provided', () => {
    const w = wrap({ placeholder: 'Pick one' })
    expect(w.vm.$.setupState.computedPlaceholder).toBe('Pick one')
  })

  it('showDrawer is initially false', () => {
    expect(wrap().vm.$.setupState.showDrawer).toBe(false)
  })

  it('handleTriggerClick does nothing when disabled', () => {
    const w = wrap({ disabled: true, moduleName: 'asset' })
    w.vm.$.setupState.handleTriggerClick()
    expect(w.vm.$.setupState.showDrawer).toBe(false)
  })

  it('handleTriggerClick does nothing when no moduleName', () => {
    const w = wrap({ disabled: false })
    w.vm.$.setupState.handleTriggerClick()
    expect(w.vm.$.setupState.showDrawer).toBe(false)
  })
})
