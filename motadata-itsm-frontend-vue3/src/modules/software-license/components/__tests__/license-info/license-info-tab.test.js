/**
 * Test type: Component
 * Covers: components/license-info/license-info-tab.vue — edit toggle, submit, cancel, computed
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('../../license-info/license-info-item.vue', () => ({
  default: { name: 'LicenseInfoItem', template: '<div />' },
}))

import LicenseInfoTab from '../../license-info/license-info-tab.vue'

describe('LicenseInfoTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const baseResource = {
    purchaseDate: 1,
    expiryDate: 2,
    cost: 100,
    currencyId: 1,
    purchaseCount: 3,
    version: '1.0',
    licenseKeys: ['K'],
    other: 'ignored',
  }

  function createWrapper(props = {}) {
    return shallowMount(LicenseInfoTab, {
      props: {
        resource: baseResource,
        updateApi: vi.fn().mockResolvedValue({}),
        licenseType: { systemName: 'Single Machine' },
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('starts in non-editing mode', () => {
    expect(createWrapper().vm.isEditing).toBe(false)
  })

  it('initializes formData from picked resource fields', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData.cost).toBe(100)
    expect(wrapper.vm.formData.licenseKeys).toEqual(['K'])
    expect(wrapper.vm.formData.other).toBeUndefined()
  })

  it('hidePurchaseCount is true for Unlimited Machines', () => {
    const wrapper = createWrapper({ licenseType: { systemName: 'Unlimited Machines' } })
    expect(wrapper.vm.hidePurchaseCount).toBe(true)
  })

  it('hidePurchaseCount is true for Free License', () => {
    const wrapper = createWrapper({ licenseType: { systemName: 'Free License' } })
    expect(wrapper.vm.hidePurchaseCount).toBe(true)
  })

  it('hidePurchaseCount is false for Single Machine', () => {
    expect(createWrapper().vm.hidePurchaseCount).toBe(false)
  })

  it('purchaseCountDisabled is true for Single Machine', () => {
    const wrapper = createWrapper({ licenseType: { systemName: 'Single Machine' } })
    expect(wrapper.vm.purchaseCountDisabled).toBe(true)
  })

  it('purchaseCountDisabled is false for Multiple Machines', () => {
    const wrapper = createWrapper({ licenseType: { systemName: 'Multiple Machines' } })
    expect(wrapper.vm.purchaseCountDisabled).toBe(false)
  })

  it('cancelEditing resets isEditing and processing', () => {
    const wrapper = createWrapper()
    wrapper.vm.isEditing = true
    wrapper.vm.processing = true
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.isEditing).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit calls updateApi and resets editing', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.isEditing = true
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(updateApi).toHaveBeenCalledWith(wrapper.vm.formData)
    expect(wrapper.vm.isEditing).toBe(false)
  })
})
