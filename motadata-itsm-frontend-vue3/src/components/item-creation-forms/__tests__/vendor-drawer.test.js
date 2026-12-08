import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockCreateVendorCatalogApi = vi.fn().mockResolvedValue({ id: 1 })
vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  createVendorCatalogApi: (...args) => mockCreateVendorCatalogApi(...args),
}))

vi.mock('@/modules/asset-management/components/vendor-catalog-form.vue', () => ({
  default: {
    name: 'VendorCatalogForm',
    props: ['formData', 'resetForm'],
    template: '<div class="vendor-form" />',
  },
}))

import VendorDrawer from '../vendor-drawer.vue'

const mountComp = () => mount(VendorDrawer)

describe('VendorDrawer', () => {
  beforeEach(() => {
    mockCreateVendorCatalogApi.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('formData initializes as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('trigger resets formData with defaultData', async () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.formData).toMatchObject({ address: {}, fieldValueDetails: {} })
    vi.useRealTimers()
  })

  it('trigger opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('cancelAction closes drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('resetForm updates formData', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.resetForm({ name: 'New Vendor', address: { city: 'NYC' } })
    expect(state.formData.name).toBe('New Vendor')
    expect(state.formData.address.city).toBe('NYC')
  })

  it('handleCreateCredential calls createVendorCatalogApi with formData', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.formData = { name: 'Test Vendor', address: {} }
    await state.handleCreateCredential()
    expect(mockCreateVendorCatalogApi).toHaveBeenCalledWith({ name: 'Test Vendor', address: {} })
  })

  it('handleCreateCredential closes drawer after success', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    await state.handleCreateCredential()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleCreateCredential emits refresh with the created vendor', async () => {
    mockCreateVendorCatalogApi.mockResolvedValueOnce({ id: 42, name: 'Acme' })
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleCreateCredential()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0][0]).toEqual({ id: 42, name: 'Acme' })
  })
})
