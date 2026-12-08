import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesModuleName: (name) => `custom_${name}`,
}))

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset' },
}))

vi.mock('@/modules/asset-management/api/asset-group-api', () => ({
  getAssetGroupsApi: vi
    .fn()
    .mockResolvedValue({ items: [{ id: 1, name: 'Group A', archived: false }] }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

import AssetGroupPicker from '@components/data-picker/asset-group-picker.vue'

describe('AssetGroupPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(AssetGroupPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('disabled')).toBe(false)
    expect(w.props('multiple')).toBe(false)
    expect(w.props('asInput')).toBe(true)
    expect(w.props('keepUnassigned')).toBe(true)
  })

  it('transformAssetGroup adds unassigned when keepUnassigned is true', () => {
    const w = wrap({ keepUnassigned: true })
    const result = w.vm.$.setupState.transformAssetGroup({
      items: [{ id: 1, name: 'G1', archived: false }],
    })
    expect(result[0]).toMatchObject({ key: 0, text: 'unassigned' })
    expect(result[1]).toMatchObject({ key: 1, text: 'G1  ' })
  })

  it('transformAssetGroup skips unassigned when keepUnassigned is false', () => {
    const w = wrap({ keepUnassigned: false })
    const result = w.vm.$.setupState.transformAssetGroup({
      items: [{ id: 1, name: 'G1', archived: false }],
    })
    expect(result[0]).toMatchObject({ key: 1 })
  })

  it('transformAssetGroup marks archived items as disabled', () => {
    const w = wrap()
    const result = w.vm.$.setupState.transformAssetGroup({
      items: [{ id: 2, name: 'G2', archived: true }],
    })
    const archivedItem = result.find((r) => r.key === 2)
    expect(archivedItem.disabled).toBe(true)
    expect(archivedItem.text).toContain('deleted')
  })

  it('computes derivedModuleName from moduleName prop', () => {
    const w = wrap({ moduleName: 'myModule' })
    expect(w.vm.$.setupState.derivedModuleName).toBe('custom_myModule')
  })
})
