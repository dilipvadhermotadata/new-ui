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
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  searchComputerAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({ getAssetTypeRestFromModule: { asset_hardware: 'hardware' } }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn((m, q) => q) }))
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@motadata/ui', () => ({ errorToast: vi.fn() }))

import ExcludedComputerDrawer from '@/modules/asset-management/components/mandatory-software/excluded-computer-drawer.vue'

describe('ExcludedComputerDrawer (mandatory-software)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ExcludedComputerDrawer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('isAddDrawerOpen starts false', () => {
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('bulkUpdateErrors starts null', () => {
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('selectionChange updates selectedItems', () => {
    wrapper.vm.selectionChange([{ id: 5 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 5 }])
  })
})
