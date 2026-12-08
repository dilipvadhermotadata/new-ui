/**
 * Test type: Integration (cross-cutting flow)
 * Real units: software-license-form (tested via its handleSelectedSoftwareLicenseType)
 *   + license-type helper
 * Mocked boundary: HTTP, child pickers
 *
 * Verifies that the form's branching logic for purchase-count
 * visibility/disabled stays consistent with the rules encoded in
 * licenseTypeSystemNameMap + availableCountMap.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: vi.fn(() => vi.fn().mockResolvedValue({})),
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({
  default: { name: 'CurrencyPicker', template: '<div />' },
}))

vi.mock('@/modules/software-license/components/asset-selection-component.vue', () => ({
  default: { name: 'AssetSelectionComponent', template: '<div />' },
}))

vi.mock('@/components/data-picker/software-license-type-picker.vue', () => ({
  default: { name: 'SoftwareLicenseTypePicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchSoftwareAssetsSoftwareLicenseApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypeApi: vi.fn().mockResolvedValue({ id: 1, name: 'Single Machine' }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({ software_licenseForm: ref({ fields: [] }) })),
}))

import SoftwareLicenseForm from '@/modules/software-license/components/software-license-form.vue'
import {
  licenseTypeSystemNameMap,
  getAvailableCountForLicenseType,
} from '@/modules/software-license/helpers/license-type'

describe('License form flow — form + license-type rules integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(SoftwareLicenseForm, {
      props: {
        formData: {
          displayName: 'L',
          productId: 1,
          licenceTypeId: 2,
          isSuite: false,
          softwareAssetIds: [],
          fieldValueDetails: {},
        },
        resetForm: vi.fn(),
        ...props,
      },
    })
  }

  it('takePurchaseCount aligns with the helper for SINGLE_MACHINE', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSelectedSoftwareLicenseType({
      name: licenseTypeSystemNameMap.SINGLE_MACHINE,
    })
    // Form branch: takePurchaseCount=true
    expect(wrapper.vm.takePurchaseCount).toBe(true)
    // Helper agrees: 'purchase' is in the available count types
    expect(
      getAvailableCountForLicenseType(licenseTypeSystemNameMap.SINGLE_MACHINE)
    ).toContain('purchase')
  })

  it('takePurchaseCount aligns with the helper for UNLIMITED_USERS', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSelectedSoftwareLicenseType({
      name: licenseTypeSystemNameMap.UNLIMITED_USERS,
    })
    expect(wrapper.vm.takePurchaseCount).toBe(false)
    expect(getAvailableCountForLicenseType(licenseTypeSystemNameMap.UNLIMITED_USERS)).toEqual([])
  })

  it('FREE_LICENSE: form hides purchase count + helper returns empty', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSelectedSoftwareLicenseType({
      name: licenseTypeSystemNameMap.FREE_LICENSE,
    })
    expect(wrapper.vm.takePurchaseCount).toBe(false)
    expect(getAvailableCountForLicenseType(licenseTypeSystemNameMap.FREE_LICENSE)).toEqual([])
  })

  it('VOLUME_USERS: form shows purchase count, helper has allocation+purchase', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSelectedSoftwareLicenseType({
      name: licenseTypeSystemNameMap.VOLUME_USERS,
    })
    expect(wrapper.vm.takePurchaseCount).toBe(true)
    expect(getAvailableCountForLicenseType(licenseTypeSystemNameMap.VOLUME_USERS)).toEqual([
      'allocation',
      'purchase',
    ])
  })

  it('SINGLE_USER auto-disables purchase count (form) — helper has no installation', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSelectedSoftwareLicenseType({
      name: licenseTypeSystemNameMap.SINGLE_USER,
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.purchaseCountDisabled).toBe(true)
    expect(
      getAvailableCountForLicenseType(licenseTypeSystemNameMap.SINGLE_USER)
    ).not.toContain('installation')
  })

  it('OEM auto-disables purchase count (form) and includes installation in helper', async () => {
    const wrapper = createWrapper()
    wrapper.vm.handleSelectedSoftwareLicenseType({
      name: licenseTypeSystemNameMap.OEM,
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.purchaseCountDisabled).toBe(true)
    expect(
      getAvailableCountForLicenseType(licenseTypeSystemNameMap.OEM)
    ).toContain('installation')
  })
})
