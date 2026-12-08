/**
 * Test type: Component
 * Covers: software-license-form.vue — Location / Department / Vendor / Company (MSP-gated)
 * pickers on manual create.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, h } from 'vue'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/state/msp-config', async () => {
  const { ref } = await import('vue')
  const enableMsp = ref(false)
  return { __enableMsp: enableMsp, useMspConfigComputed: () => ({ enableMsp }) }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => () => Promise.resolve(),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ software_licenseForm: ref({ fields: [] }) }),
}))

vi.mock('@/constants', () => ({
  default: { SOFTWARE_LICENSE: 'software_license', ASSET_SOFTWARE: 'asset_software' },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchSoftwareAssetsSoftwareLicenseApi: vi.fn(() => Promise.resolve([])),
}))

vi.mock('@/modules/asset-management/api/software-license-type-api', () => ({
  getSoftwareLicenseTypeApi: vi.fn(() => Promise.resolve({ name: 'Volume Users' })),
}))

vi.mock('@/components/data-picker/currency-picker.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/data-picker/software-license-type-picker.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/data-picker/product-picker.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/form-consumer.vue', () => ({ default: { render: () => null } }))
vi.mock('../asset-selection-component.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/data-picker/vendor-picker.vue', () =>
  bindingStub('VendorPicker', ['modelValue'])
)
vi.mock('@/components/data-picker/company-picker.vue', () =>
  bindingStub('CompanyPicker', ['modelValue'])
)

import { __enableMsp } from '@/state/msp-config'
import SoftwareLicenseForm from '../software-license-form.vue'

const wrap = {
  render() {
    return h('div', this.$slots.default?.())
  },
}

// Global Floto*/M* components are app-registered; register the stubs so they resolve here.
const GLOBALS = {
  FlotoFormItem: wrap,
  FlotoTagsPicker: { render: () => null },
  FlotoDatePicker: { render: () => null },
  MRow: wrap,
  MCol: wrap,
  MCheckbox: wrap,
  MInputGroup: wrap,
  MInputNumber: { render: () => null },
  FlotoLocationPicker: bindingStubComponent('FlotoLocationPicker', ['modelValue']),
  FlotoDepartmentPicker: bindingStubComponent('FlotoDepartmentPicker', ['modelValue']),
}

const mountForm = () =>
  mount(SoftwareLicenseForm, {
    props: {
      formData: {
        displayName: 'L',
        productId: 1,
        licenceTypeId: 0,
        isSuite: false,
        softwareAssetIds: [],
        locationId: 7,
        departmentId: 2,
        vendorId: 5,
        companyId: 9,
      },
      resetForm: vi.fn(),
    },
    global: { components: GLOBALS, stubs: GLOBALS },
  })

describe('SoftwareLicenseForm — org fields', () => {
  beforeEach(() => {
    __enableMsp.value = false
  })

  it('binds location, department and vendor pickers to formData', () => {
    const wrapper = mountForm()
    expectBound(wrapper, 'FlotoLocationPicker', 'modelValue', 7)
    expectBound(wrapper, 'FlotoDepartmentPicker', 'modelValue', 2)
    expectBound(wrapper, 'VendorPicker', 'modelValue', 5)
  })

  it('hides company when MSP is disabled', () => {
    expect(mountForm().find('.stub-CompanyPicker').exists()).toBe(false)
  })

  it('shows company bound to formData when MSP is enabled', () => {
    __enableMsp.value = true
    expectBound(mountForm(), 'CompanyPicker', 'modelValue', 9)
  })
})
