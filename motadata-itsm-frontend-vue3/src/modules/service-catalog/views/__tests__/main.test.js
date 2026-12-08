import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'service-catalog' }),
  onBeforeRouteLeave: vi.fn(),
  RouterView: { name: 'RouterView', template: '<div />' },
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['admin.service_catalog'] },
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['admin.service_catalog', 'request'] },
  }),
}))

vi.mock('@state/category/helpers', () => ({
  useCategoryMethods: () => ({
    fetchCategories: vi.fn().mockResolvedValue([]),
  }),
}))

const mockSetCurrentModule = vi.fn()
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
  }),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

vi.mock('../../composables/useInitServiceCatalogModule', () => ({
  useInitServiceCatalogModule: () => vi.fn().mockResolvedValue(undefined),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import ServiceCatalogMain from '../main.vue'

describe('ServiceCatalogMain view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogMain)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls setCurrentModule with service-catalog', () => {
    shallowMount(ServiceCatalogMain)
    expect(mockSetCurrentModule).toHaveBeenCalledWith('service-catalog')
  })

  it('sets hasPermission true when user has admin.service_catalog permission', () => {
    const wrapper = shallowMount(ServiceCatalogMain)
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })
})
