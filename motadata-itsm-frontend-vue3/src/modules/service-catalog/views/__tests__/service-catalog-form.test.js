import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/utils/status', () => ({
  DraftPublishedStatusOptions: () => [
    { text: 'draft', key: 'draft' },
    { text: 'published', key: 'published' },
  ],
}))

const mockGetServiceCatalogsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogsApi: (...args) => mockGetServiceCatalogsApi(...args),
}))

vi.mock('../../components/category-selector.vue', () => ({
  default: { name: 'CategorySelector', template: '<div />' },
}))

vi.mock('../../components/service-catalog-item.vue', () => ({
  default: { name: 'ServiceCatalogItem', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import ServiceCatalogFormView from '../service-catalog-form.vue'

describe('ServiceCatalogFormView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes activeCategory with id 0', () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    expect(wrapper.vm.$.setupState.activeCategory).toEqual({ id: 0 })
  })

  it('initializes searchTerm as null', () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    expect(wrapper.vm.$.setupState.searchTerm).toBeNull()
  })

  it('initializes localeLoaded as true', () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    expect(wrapper.vm.$.setupState.localeLoaded).toBe(true)
  })

  it('initializes selectedService as undefined', () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    expect(wrapper.vm.$.setupState.selectedService).toBeUndefined()
  })

  it('setActiveService sets selectedService', async () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    const service = { id: 5, name: 'Test' }
    wrapper.vm.$.setupState.setActiveService(service)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.selectedService).toEqual(service)
  })

  it('setActiveService emits change event', async () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    const service = { id: 5, name: 'Test' }
    wrapper.vm.$.setupState.setActiveService(service)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handleBackNavigation clears selectedService', async () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    wrapper.vm.$.setupState.selectedService = { id: 5 }
    wrapper.vm.$.setupState.handleBackNavigation()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.selectedService).toBeUndefined()
  })

  it('emits reset-form on handleBackNavigation', async () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    wrapper.vm.$.setupState.handleBackNavigation()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('reset-form')).toBeTruthy()
  })

  it('calls getServiceCatalogsApi in getServices', async () => {
    const wrapper = shallowMount(ServiceCatalogFormView)
    await wrapper.vm.$.setupState.getServices(10, 0)
    expect(mockGetServiceCatalogsApi).toHaveBeenCalled()
  })
})
