import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { mockGetVendorCatalogsApi } = vi.hoisted(() => ({
  mockGetVendorCatalogsApi: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: mockGetVendorCatalogsApi,
}))

import VendorTab from '../../../../components/asset-movement-detail/asset-movement-tabs/vendor-tab.vue'
import AddressForm from '@/components/address-form.vue'

describe('VendorTab', () => {
  const resource = { id: 1, movementType: 'send_to_repair', vendorId: 10 }
  const apiVendor = {
    id: 10,
    displayName: 'Acme Corp',
    contactPerson: 'John Doe',
    contactNo: '111222333',
    email: 'acme@vendor.com',
    address: { street: 'Street 1', city: 'City', country: 'Country' },
  }

  const mountComponent = (resourceOverrides = {}) =>
    shallowMount(VendorTab, {
      props: { resource: { ...resource, ...resourceOverrides } },
      global: { plugins: [createPinia()] },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockGetVendorCatalogsApi.mockResolvedValue({ items: [apiVendor], total: 1 })
  })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches the vendor by id on mount', () => {
    mountComponent()
    expect(mockGetVendorCatalogsApi).toHaveBeenCalledTimes(1)
    expect(mockGetVendorCatalogsApi).toHaveBeenCalledWith({ ids: [10] })
  })

  it('does not fetch for asset_transfer movement', () => {
    mountComponent({ movementType: 'asset_transfer' })
    expect(mockGetVendorCatalogsApi).not.toHaveBeenCalled()
  })

  it('does not fetch when vendorId is missing', () => {
    mountComponent({ vendorId: undefined })
    expect(mockGetVendorCatalogsApi).not.toHaveBeenCalled()
  })

  it('populates vendor state from the API response', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.vendor).toEqual(apiVendor)
  })

  it('binds fetched vendor fields to the read-only items', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })
    expect(items).toHaveLength(3)
    expect(items[0].attributes('model-value')).toBe('Acme Corp')
    expect(items[1].attributes('model-value')).toBe('John Doe')
    expect(items[2].attributes('model-value')).toBe('acme@vendor.com')
  })

  it('passes the vendor address from the API to AddressForm', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.findComponent(AddressForm).props('modelValue')).toEqual(apiVendor.address)
  })

  it('falls back to empty vendor when the API returns no items', async () => {
    mockGetVendorCatalogsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.vendor).toEqual({})
  })

  it('refetches when the vendorId changes', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const newVendor = { ...apiVendor, id: 20, displayName: 'Other Vendor' }
    mockGetVendorCatalogsApi.mockResolvedValue({ items: [newVendor], total: 1 })
    await wrapper.setProps({ resource: { ...resource, vendorId: 20 } })
    await flushPromises()
    expect(mockGetVendorCatalogsApi).toHaveBeenLastCalledWith({ ids: [20] })
    expect(wrapper.vm.$.setupState.vendor).toEqual(newVendor)
  })

  it('clears stale vendor data while the refetch is pending', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    mockGetVendorCatalogsApi.mockReturnValue(new Promise(() => {}))
    await wrapper.setProps({ resource: { ...resource, vendorId: 20 } })
    expect(wrapper.vm.$.setupState.vendor).toEqual({})
  })

  it('hides vendor fields for asset_transfer movement', () => {
    const wrapper = mountComponent({ movementType: 'asset_transfer' })
    expect(wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })).toHaveLength(0)
  })
})
