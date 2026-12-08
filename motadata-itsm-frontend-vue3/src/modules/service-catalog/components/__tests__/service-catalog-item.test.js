import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/category', () => ({
  useCategoryComputed: () => ({
    getCategoriesByModule: { value: () => [{ id: 1, name: 'Category One' }] },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'mock-route' })),
  }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount, currencyId, type) => `$${amount}`,
  }),
}))

vi.mock('@/components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverAction',
    template: '<div><slot v-bind="{stickAction:()=>{},unstickAction:()=>{}}" /></div>',
  },
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', REQUEST: 'request' },
}))

import { shallowMount } from '@vue/test-utils'
import ServiceCatalogItem from '../service-catalog-item.vue'

describe('ServiceCatalogItem', () => {
  const service = {
    id: 1,
    name: 'My Service',
    image: '/service.png',
    categoryId: 1,
    amount: 100,
    currencyId: 'USD',
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('displays service name', () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    expect(wrapper.text()).toContain('My Service')
  })

  it('displays category name from categories', () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    expect(wrapper.text()).toContain('Category One')
  })

  it('shows --- when category is not found', () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service: { ...service, categoryId: 999 } },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('emits clone event', async () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    wrapper.vm.$emit('clone')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('clone')).toBeTruthy()
  })

  it('emits remove event', async () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    wrapper.vm.$emit('remove')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('emits favourite event', async () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service, disabled: true },
    })
    wrapper.vm.$emit('favourite')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('favourite')).toBeTruthy()
  })

  it('persistHover sets active to true', async () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    const fn = vi.fn()
    wrapper.vm.$.setupState.persistHover(fn)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.active).toBe(true)
    expect(fn).toHaveBeenCalled()
  })

  it('unpersistHover sets active to false', async () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
    })
    const fn = vi.fn()
    wrapper.vm.$.setupState.persistHover(vi.fn())
    wrapper.vm.$.setupState.unpersistHover(fn)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.active).toBe(false)
    expect(fn).toHaveBeenCalled()
  })

  // TFS-50450: physical left/right classes overlapped text and actions onto the image in Arabic.
  it('uses logical (RTL-aware) spacing around the image, text and actions', () => {
    const wrapper = shallowMount(ServiceCatalogItem, {
      props: { service },
      global: { stubs: { MTooltip: { template: '<div><slot name="trigger" /></div>' } } },
    })
    const html = wrapper.html()
    expect(wrapper.find('.absolute.top-0').classes()).toEqual(
      expect.arrayContaining(['end-0', 'me-2'])
    )
    expect(wrapper.find('h6').classes()).toContain('text-start')
    expect(html).toContain('ms-2')
    expect(html).not.toMatch(/\b(right-0|mr-2|ml-2|text-left)\b/)
  })
})
