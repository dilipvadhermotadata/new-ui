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
vi.mock('@constants', () => ({ default: { ASSET_SOFTWARE: 'asset_software' } }))
vi.mock('@/state/category/api', () => ({ getCategoriesApi: vi.fn(() => Promise.resolve([])) }))
vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({ default: { template: '<div />', name: 'HierarchyExplorer' } }))
vi.mock('@/modules/category/category-api', () => ({
  removeCategoryApi: vi.fn(() => Promise.resolve()),
  updateCategoriesApi: vi.fn(() => Promise.resolve([])),
  updateCategoryApi: vi.fn(() => Promise.resolve({})),
  createCategoriesApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('../../components/software-category-list-item.vue', () => ({ default: { template: '<div />', name: 'SoftwareCategoryItem' } }))
vi.mock('../../components/software-list-category-form.vue', () => ({ default: { template: '<div />', name: 'SoftwareListCategoryForm' } }))

import SoftwareCategoryList from '../../views/software-category-list.vue'

describe('SoftwareCategoryList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SoftwareCategoryList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(SoftwareCategoryList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('data starts as empty array', () => {
    const wrapper = shallowMount(SoftwareCategoryList, {
      global: { plugins: [createPinia()] },
    })
    expect(Array.isArray(wrapper.vm.data)).toBe(true)
    expect(wrapper.vm.data).toHaveLength(0)
  })

  it('sortable starts as true', () => {
    const wrapper = shallowMount(SoftwareCategoryList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.sortable).toBe(true)
  })
})
