import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockCreateProductCatalogApi = vi.fn().mockResolvedValue({ id: 42, displayName: 'New Product' })
const mockCreateProductVendorApi = vi.fn().mockResolvedValue({ id: 100 })

vi.mock('@/modules/asset-management/api/product-catalog-api', () => ({
  createProductCatalogApi: (...args) => mockCreateProductCatalogApi(...args),
}))
vi.mock('@/modules/asset-management/api/product-vendor-api', () => ({
  createProductVendorApi: (...args) => mockCreateProductVendorApi(...args),
}))
vi.mock('@/modules/asset-management/components/product-catalog-form.vue', () => ({
  default: { name: 'ProductCatalogForm', props: ['formData'], template: '<div class="product-form" />' },
}))

import ProductCatalogDrawer from '../product-catalog-drawer.vue'

const mountComp = () =>
  mount(ProductCatalogDrawer, { props: { vendorId: 7, currencyId: 3 } })

describe('ProductCatalogDrawer', () => {
  beforeEach(() => {
    mockCreateProductCatalogApi.mockClear()
    mockCreateProductVendorApi.mockClear()
  })

  it('renders without errors', () => {
    expect(mountComp().exists()).toBe(true)
  })

  it('isDrawerOpen initializes as false', () => {
    expect(mountComp().vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('trigger opens drawer after timeout and resets formData', () => {
    vi.useFakeTimers()
    const state = mountComp().vm.$.setupState
    state.trigger()
    expect(state.formData).toEqual({ fieldValueDetails: {} })
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('cancelAction closes drawer', () => {
    const state = mountComp().vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleCreateProduct creates product then links to vendor+currency', async () => {
    const state = mountComp().vm.$.setupState
    state.formData = { displayName: 'Router', productType: 5 }
    await state.handleCreateProduct()
    expect(mockCreateProductCatalogApi).toHaveBeenCalledWith({
      displayName: 'Router',
      productType: 5,
      enabled: true,
    })
    expect(mockCreateProductVendorApi).toHaveBeenCalledWith(
      { productId: 42, vendorId: 7, currencyId: 3, enabled: true },
      'product'
    )
  })

  it('handleCreateProduct closes drawer and emits refresh with product+link', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.formData = { displayName: 'Router' }
    await state.handleCreateProduct()
    expect(state.isDrawerOpen).toBe(false)
    const refresh = wrapper.emitted('refresh')
    expect(refresh).toBeTruthy()
    expect(refresh[0][0]).toMatchObject({
      product: { id: 42 },
      link: { id: 100 },
    })
  })

  it('skips vendor link and stays open when product creation fails', async () => {
    mockCreateProductCatalogApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    await expect(state.handleCreateProduct()).rejects.toThrow('boom')
    expect(mockCreateProductVendorApi).not.toHaveBeenCalled()
    expect(state.isDrawerOpen).toBe(true)
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })
})
