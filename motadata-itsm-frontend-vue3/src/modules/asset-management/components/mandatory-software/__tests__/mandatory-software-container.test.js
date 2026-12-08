import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET_SOFTWARE: 'asset_software',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
  updateApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_software: 'software' },
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((mod, q) => q),
}))

vi.mock('../../../api/mandatory-software-api', () => ({
  getMandatoryAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('./add-mandatory-software-drawer.vue', () => ({
  default: { name: 'AddMandatorySoftwareDrawer', template: '<div/>' },
}))

vi.mock('./excluded-computer-drawer.vue', () => ({
  default: { name: 'ExcludedComputerDrawer', template: '<div/>' },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetSelectionList', template: '<div/>' },
}))

import MandatorySoftwareContainer from '../mandatory-software-container.vue'
import { updateApi } from '@/modules/asset/asset-api'
import { getMandatoryAssetsApi } from '../../../api/mandatory-software-api'

describe('MandatorySoftwareContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () =>
    shallowMount(MandatorySoftwareContainer, {
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('refreshList calls excludedListRef.refresh if ref exists', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const refreshFn = vi.fn()
    state.excludedListRef = { refresh: refreshFn }
    state.refreshList()
    expect(refreshFn).toHaveBeenCalled()
  })

  it('updateIgnoreVersion calls updateApi with toggled ignoreVersion', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.updateIgnoreVersion({ id: 3, ignoreVersion: false })
    expect(updateApi).toHaveBeenCalledWith(
      'asset_software',
      expect.objectContaining({ id: 3, ignoreVersion: true }),
      'mandatory_software'
    )
  })

  it('getMandatoryAssets calls getMandatoryAssetsApi', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const criterias = { quals: [] }
    await state.getMandatoryAssets(null, criterias, 10, 0)
    expect(getMandatoryAssetsApi).toHaveBeenCalledWith('asset_software', criterias, 10, 0)
  })

  it('getMandatoryAssets adds isMandatory:true criteria to quals', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const criterias = { quals: [] }
    await state.getMandatoryAssets(null, criterias, 10, 0)
    expect(criterias.quals.length).toBeGreaterThan(0)
  })

  it('handleRemove calls updateApi with isMandatory false', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.excludedListRef = { refresh: vi.fn() }
    await state.handleRemove({ id: 7 })
    expect(updateApi).toHaveBeenCalledWith(
      'asset_software',
      expect.objectContaining({ id: 7, isMandatory: false }),
      'mandatory_software',
      'delete'
    )
  })

  it('handleRemove calls refreshList after removal', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const refreshFn = vi.fn()
    state.excludedListRef = { refresh: refreshFn }
    await state.handleRemove({ id: 7 })
    expect(refreshFn).toHaveBeenCalled()
  })
})
