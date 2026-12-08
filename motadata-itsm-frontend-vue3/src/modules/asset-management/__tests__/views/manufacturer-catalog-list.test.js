import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('../../components/manufacturer-catalog-form.vue', () => ({ default: { template: '<div />', name: 'ManufacturerCatalogForm' } }))
vi.mock('./product-catalog-list.vue', () => ({ default: { template: '<div />', name: 'ProductCatalogList' } }))
vi.mock('../../api/manufacturer-catalog-api', () => ({
  getManufacturerCatalogsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteManufacturerCatalogApi: vi.fn(() => Promise.resolve()),
  updateManufacturerCatalogApi: vi.fn(() => Promise.resolve({})),
  createManufacturerCatalogApi: vi.fn(() => Promise.resolve({})),
}))

import ManufacturerCatalogList from '../../views/manufacturer-catalog-list.vue'

describe('ManufacturerCatalogList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ManufacturerCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(ManufacturerCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('currentSelectedItemId starts as null', () => {
    const wrapper = shallowMount(ManufacturerCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })

  it('tableColumns is a computed array with expected keys', () => {
    const wrapper = shallowMount(ManufacturerCatalogList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('actions')
  })
})
