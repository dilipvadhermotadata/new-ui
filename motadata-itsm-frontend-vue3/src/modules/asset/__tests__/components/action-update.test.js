import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockBulkUpdateApi = vi.fn().mockResolvedValue({ failed: [] })

vi.mock('../../asset-api', () => ({
  bulkUpdateApi: (...args) => mockBulkUpdateApi(...args),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: [] } }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: { value: [] } }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ assetForm: { value: { fields: [] } } }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    asset_hardwareAskForApproval: { value: false },
    cmdbAskForApproval: { value: false },
  }),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn().mockReturnValue([]),
  customFieldForAssetType: vi.fn().mockReturnValue([]),
  customFieldAttributesTypePrefix: vi.fn().mockReturnValue('asset'),
}))

vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_hardware: 'asset_hardware', cmdb: 'cmdb' },
  getAssetTypeSystemName: { asset_hardware: 'asset_hardware', cmdb: 'cmdb' },
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn().mockReturnValue(null),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn().mockReturnValue([]),
}))

vi.mock('@components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/asset-group-picker.vue', () => ({
  default: { name: 'AssetGroupPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/software-type-picker.vue', () => ({
  default: { name: 'SoftwareTypePicker', template: '<div />' },
}))

vi.mock('@components/data-picker/asset-condition-picker.vue', () => ({
  default: { name: 'AssetConditionPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))

vi.mock('@components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

import Update from '../../components/action-menu-items/update.vue'

describe('Update', () => {
  let wrapper

  const defaultProps = {
    selectedIds: [1, 2, 3],
    moduleName: 'asset_hardware',
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(Update, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawerForm', () => {
    const form = wrapper.findComponent({ name: 'FlotoDrawerForm' })
    expect(form.exists()).toBe(true)
  })

  it('showForm is false initially', () => {
    expect(wrapper.vm.showForm).toBe(false)
  })

  it('processing is false initially', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('formData has append=true initially', () => {
    expect(wrapper.vm.formData.append).toBe(true)
  })

  it('emits trigger on triggerAction', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('shows form after 400ms on triggerAction', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showForm).toBe(true)
    vi.useRealTimers()
  })

  it('open() exposed method sets showForm to true', () => {
    wrapper.vm.open()
    expect(wrapper.vm.showForm).toBe(true)
  })

  it('toggleField sets value when event is provided', () => {
    wrapper.vm.toggleField('newValue', 'statusId')
    expect(wrapper.vm.formData.statusId).toBe('newValue')
  })

  it('toggleField removes field when event is falsy (not 0/false)', () => {
    wrapper.vm.formData = { statusId: 5, append: true }
    wrapper.vm.toggleField(null, 'statusId')
    expect(wrapper.vm.formData.statusId).toBeUndefined()
  })

  it('toggleField keeps 0 as a valid value', () => {
    wrapper.vm.toggleField(0, 'someField')
    expect(wrapper.vm.formData.someField).toBe(0)
  })

  it('toggleField keeps false as a valid value', () => {
    wrapper.vm.toggleField(false, 'boolField')
    expect(wrapper.vm.formData.boolField).toBe(false)
  })

  it('customFields returns array', () => {
    expect(Array.isArray(wrapper.vm.customFields)).toBe(true)
  })

  it('getAskForApproval computed returns false by default', () => {
    expect(wrapper.vm.getAskForApproval).toBe(false)
  })

  it('handleFormSubmit calls bulkUpdateApi', async () => {
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
    await wrapper.vm.handleFormSubmit()
    expect(mockBulkUpdateApi).toHaveBeenCalled()
  })

  it('handleFormSubmit emits done on success', async () => {
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
    await wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleFormSubmit emits bulk-update-error when items fail', async () => {
    mockBulkUpdateApi.mockResolvedValue({ failed: [{ id: 1 }] })
    await wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('handleFormSubmit calls bulkUpdateApi with correct args', async () => {
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
    await wrapper.vm.handleFormSubmit()
    expect(mockBulkUpdateApi).toHaveBeenCalledWith(
      'asset_hardware',
      [1, 2, 3],
      expect.objectContaining({ type: 'asset_hardware' }),
      undefined,
      undefined,
      undefined
    )
  })

  it('sets showForm false when FlotoDrawerForm emits cancel', async () => {
    wrapper.vm.showForm = true
    const form = wrapper.findComponent({ name: 'FlotoDrawerForm' })
    await form.vm.$emit('cancel')
    expect(wrapper.vm.showForm).toBe(false)
  })

  describe('warranty / audit / manufacturer fields (PMG-40416)', () => {
    it('renders all four new fields for hardware assets', () => {
      const w = createWrapper({ moduleName: 'asset_hardware' })
      expect(w.find('#warranty-start-date-picker').exists()).toBe(true)
      expect(w.find('#warranty-expiration-date-picker').exists()).toBe(true)
      expect(w.find('#audit-date-picker').exists()).toBe(true)
      expect(w.find('#manufacturer-picker').exists()).toBe(true)
    })

    it('renders date fields but hides manufacturer for non-IT assets', () => {
      const w = createWrapper({ moduleName: 'asset_non_it' })
      expect(w.find('#warranty-start-date-picker').exists()).toBe(true)
      expect(w.find('#warranty-expiration-date-picker').exists()).toBe(true)
      expect(w.find('#audit-date-picker').exists()).toBe(true)
      expect(w.find('#manufacturer-picker').exists()).toBe(false)
    })

    it('hides all four new fields for software assets', () => {
      const w = createWrapper({ moduleName: 'asset_software' })
      expect(w.find('#warranty-start-date-picker').exists()).toBe(false)
      expect(w.find('#warranty-expiration-date-picker').exists()).toBe(false)
      expect(w.find('#audit-date-picker').exists()).toBe(false)
      expect(w.find('#manufacturer-picker').exists()).toBe(false)
    })

    it('isHardware / isHardwareOrNonIt computeds gate visibility by module', () => {
      expect(createWrapper({ moduleName: 'asset_hardware' }).vm.isHardware).toBe(true)
      expect(createWrapper({ moduleName: 'asset_non_it' }).vm.isHardware).toBe(false)
      expect(createWrapper({ moduleName: 'asset_non_it' }).vm.isHardwareOrNonIt).toBe(true)
      expect(createWrapper({ moduleName: 'asset_software' }).vm.isHardwareOrNonIt).toBe(false)
    })

    it('adds a selected warranty/audit/manufacturer value to the payload', () => {
      const w = createWrapper({ moduleName: 'asset_hardware' })
      w.vm.toggleField(1000, 'warrantyStartDate')
      w.vm.toggleField(2000, 'warrentyExpirationDate')
      w.vm.toggleField(3000, 'auditDate')
      w.vm.toggleField(7, 'manufacturerId')
      expect(w.vm.formData.warrantyStartDate).toBe(1000)
      expect(w.vm.formData.warrentyExpirationDate).toBe(2000)
      expect(w.vm.formData.auditDate).toBe(3000)
      expect(w.vm.formData.manufacturerId).toBe(7)
    })

    it('omits a blank field so it never overwrites existing asset values', () => {
      const w = createWrapper({ moduleName: 'asset_hardware' })
      w.vm.toggleField(1000, 'warrantyStartDate')
      w.vm.toggleField(undefined, 'warrantyStartDate')
      expect(w.vm.formData).not.toHaveProperty('warrantyStartDate')
    })
  })
})
