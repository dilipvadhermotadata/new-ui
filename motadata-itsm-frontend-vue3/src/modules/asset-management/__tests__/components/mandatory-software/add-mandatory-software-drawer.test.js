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
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({ getAssetTypeRestFromModule: { asset_software: 'software' } }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn((m, q) => q) }))
vi.mock('@/constants', () => ({ default: { ASSET_SOFTWARE: 'asset_software' } }))
vi.mock('@motadata/ui', () => ({ errorToast: vi.fn() }))

import AddMandatorySoftwareDrawer from '@/modules/asset-management/components/mandatory-software/add-mandatory-software-drawer.vue'

describe('AddMandatorySoftwareDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AddMandatorySoftwareDrawer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('selectedItems starts empty', () => {
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('selectionChange updates selectedItems', () => {
    wrapper.vm.selectionChange([{ id: 1 }, { id: 2 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('emits done after successful updateTicketFn', async () => {
    wrapper.vm.selectedItems = [{ id: 1 }]
    await wrapper.vm.updateTicketFn()
    expect(wrapper.emitted('done')).toBeDefined()
  })
})
