import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    ASSET: 'asset',
    CMDB: 'cmdb',
    CREDENTIAL: 'credential',
    SERVICE_CATALOG: 'service_catalog',
    IP_NETWORK: 'ip_network',
    CLOUD_NETWORK: 'cloud_network',
    PRIVATE_CLOUD_NETWORK: 'private_cloud_network',
    SNMP_PROPERTY: 'snmp_property',
    DAY_OF_YEAR: 'day_of_year',
    DEPARTMENT: 'department',
    LOCATION: 'location',
    MANUFACTURER: 'manufacturer',
    PRODUCTVENDOR: 'productvendor',
    CATEGORY: 'category',
    DEPENDENT_VALUE: 'dependent_value',
    SINGLE_COLUMN: 'single_column',
    SNMP_PROPERTY_DEVICE: 'snmp_property_device',
    PROJECT: 'project',
  }),
}))

vi.mock('moment', () => ({
  default: () => ({
    year: () => 2025,
    format: () => '1-1-2025',
  }),
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />' },
}))

vi.mock('@/data/attachment', () => ({
  attachmentDownloadApi: vi.fn(),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    hardware: 'hardware',
    software: 'software',
    non_it_asset: 'non_it_asset',
  },
}))

const initAssetTypes = vi.fn()
vi.mock('@state/asset-type', () => ({
  useAssetTypeMethods: () => ({ initAssetTypes }),
}))

const initCiTypes = vi.fn()
vi.mock('@state/ci-type', () => ({
  useCiTypeMethods: () => ({ initCiTypes }),
}))

const mockGetSupportDataApi = vi.fn().mockResolvedValue([])
vi.mock('../import-csv-api', () => ({
  getSupportDataApi: (...a) => mockGetSupportDataApi(...a),
  MAX_UNIQUE_IDENTIFIERS: 6,
}))

import UploadStep from '../step-1.vue'

describe('UploadStep (step-1)', () => {
  beforeEach(() => {
    initAssetTypes.mockClear()
    initCiTypes.mockClear()
    mockGetSupportDataApi.mockReset()
    mockGetSupportDataApi.mockResolvedValue([])
  })

  const mountComponent = (props = {}) =>
    shallowMount(UploadStep, {
      props: {
        moduleName: 'user',
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name UploadStep', () => {
    expect(mountComponent().vm.$options.name).toBe('UploadStep')
  })

  it('defaults importFileType to csv', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.currentImportFileType).toBe('csv')
  })

  it('emits update:importFileType when changed', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.currentImportFileType = 'excel'
    expect(wrapper.emitted('update:importFileType')).toBeTruthy()
    expect(wrapper.emitted('update:importFileType')[0][0]).toBe('excel')
  })

  it('emits update:dateFormat when date format changes', () => {
    const wrapper = mountComponent({ dateFormat: 'dd-MM-yyyy HH:mm' })
    wrapper.vm.$.setupState.currentDateFormat = 'yyyy-MM-dd HH:mm'
    expect(wrapper.emitted('update:dateFormat')).toBeTruthy()
  })

  it('file computed returns array with modelValue when present', () => {
    const wrapper = mountComponent({ modelValue: { name: 'test.csv' } })
    expect(wrapper.vm.$.setupState.file).toEqual([{ name: 'test.csv' }])
  })

  it('file computed returns empty array when no modelValue', () => {
    const wrapper = mountComponent({ modelValue: null })
    expect(wrapper.vm.$.setupState.file).toEqual([])
  })

  it('file setter emits null for empty array', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.file = []
    expect(wrapper.emitted('update:modelValue')[0][0]).toBeNull()
  })

  it('file setter emits first element of array', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.file = [{ name: 'new.csv' }]
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ name: 'new.csv' })
  })

  it('isLinkDisabled true for service_catalog without selection', () => {
    const wrapper = mountComponent({ moduleName: 'service_catalog' })
    expect(wrapper.vm.$.setupState.isLinkDisabled).toBe(true)
  })

  it('resetFormData clears the file', () => {
    const wrapper = mountComponent({ modelValue: { name: 'test.csv' } })
    wrapper.vm.$.setupState.resetFormData()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('initializes the asset-type store on mount for the asset module', () => {
    mountComponent({ moduleName: 'asset' })
    expect(initAssetTypes).toHaveBeenCalledTimes(1)
    expect(initCiTypes).not.toHaveBeenCalled()
  })

  it('initializes the ci-type store on mount for the cmdb module', () => {
    mountComponent({ moduleName: 'cmdb' })
    expect(initCiTypes).toHaveBeenCalledTimes(1)
    expect(initAssetTypes).not.toHaveBeenCalled()
  })

  it('does not initialize the asset-type or ci-type store for other modules', () => {
    mountComponent({ moduleName: 'credential' })
    expect(initAssetTypes).not.toHaveBeenCalled()
    expect(initCiTypes).not.toHaveBeenCalled()
  })

  it('emits the raw file once the upload is done', () => {
    const wrapper = mountComponent()
    const raw = { name: 'a.csv' }
    wrapper.vm.$.setupState.handleFileListUpdated([{ status: 'uploading', originFileObj: raw }])
    expect(wrapper.emitted('file-uploaded')).toBeFalsy()
    wrapper.vm.$.setupState.handleFileListUpdated([{ status: 'done', originFileObj: raw }])
    expect(wrapper.emitted('file-uploaded')).toEqual([[raw]])
  })

  describe('unique identifier (asset import)', () => {
    const column = (columnKey, columnName, extra = {}) => ({
      columnKey,
      columnName,
      groupName: null,
      uniqueIdentifierSupported: true,
      defaultUniqueIdentifier: false,
      ...extra,
    })
    const supportColumns = [
      column('name', 'Asset Name', { groupName: 'asset_hardware', defaultUniqueIdentifier: true }),
      column('serial', 'Serial Number', { groupName: 'hardware_property_group' }),
      column('acq', 'Acquisition Date', { uniqueIdentifierSupported: false }),
    ]
    const mountAsset = async (props = {}) => {
      mockGetSupportDataApi.mockResolvedValue(supportColumns)
      const wrapper = mountComponent({
        moduleName: 'asset',
        subModuleName: 'asset_hardware',
        assetCiType: 5,
        ...props,
      })
      await flushPromises()
      return wrapper
    }

    it('renders the field for the asset and CMDB modules only', () => {
      expect(mountComponent({ moduleName: 'asset' }).html()).toContain('unique-identifier')
      expect(mountComponent({ moduleName: 'cmdb' }).html()).toContain('unique-identifier')
      expect(mountComponent({ moduleName: 'user' }).html()).not.toContain('unique-identifier')
    })

    it('loads options for the selected asset type and keeps only eligible ones', async () => {
      const wrapper = await mountAsset()
      expect(mockGetSupportDataApi).toHaveBeenCalledWith('asset', { assetCiType: 5 })
      expect(wrapper.vm.$.setupState.uniqueIdentifierOptions).toEqual([
        { key: 'name', text: 'Asset Name', isDefault: true, disabled: false },
        {
          key: 'serial',
          text: 'hardware_property_group - Serial Number',
          isDefault: false,
          disabled: false,
        },
      ])
    })

    it('pre-selects the default identifier when nothing is selected', async () => {
      const wrapper = await mountAsset()
      expect(wrapper.emitted('update:uniqueIdentifiers')[0][0]).toEqual(['name'])
    })

    it('keeps an existing selection instead of applying the default', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['serial'] })
      expect(wrapper.emitted('update:uniqueIdentifiers')).toBeUndefined()
    })

    it('loads options for CMDB the same way as for asset', async () => {
      mockGetSupportDataApi.mockResolvedValue(supportColumns)
      const wrapper = mountComponent({ moduleName: 'cmdb', assetCiType: 5 })
      await flushPromises()
      expect(mockGetSupportDataApi).toHaveBeenCalledWith('cmdb', { assetCiType: 5 })
      expect(wrapper.emitted('update:uniqueIdentifiers')[0][0]).toEqual(['name'])
    })

    it('does not load options for a module that has neither asset nor CMDB identifiers', async () => {
      const wrapper = mountComponent({ moduleName: 'user', assetCiType: 5 })
      await flushPromises()
      expect(mockGetSupportDataApi).not.toHaveBeenCalled()
      expect(wrapper.emitted('update:uniqueIdentifiers')).toBeUndefined()
    })

    it('disables every unselected option once six are selected', async () => {
      const many = Array.from({ length: 8 }, (_, i) => column(`k${i}`, `Field ${i}`))
      mockGetSupportDataApi.mockResolvedValue(many)
      const selected = ['k0', 'k1', 'k2', 'k3', 'k4', 'k5']
      const wrapper = mountComponent({
        moduleName: 'asset',
        subModuleName: 'asset_hardware',
        assetCiType: 5,
        uniqueIdentifiers: selected,
      })
      await flushPromises()
      const options = wrapper.vm.$.setupState.uniqueIdentifierOptions
      expect(wrapper.vm.$.setupState.isMaxUniqueIdentifiersReached).toBe(true)
      expect(options.filter((o) => selected.includes(o.key)).every((o) => !o.disabled)).toBe(true)
      expect(options.filter((o) => !selected.includes(o.key)).every((o) => o.disabled)).toBe(true)
    })

    it('leaves options enabled below the maximum', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['name'] })
      expect(wrapper.vm.$.setupState.isMaxUniqueIdentifiersReached).toBe(false)
      expect(wrapper.vm.$.setupState.uniqueIdentifierOptions.every((o) => !o.disabled)).toBe(true)
    })

    it('emits the first asset type immediately when none was chosen before', async () => {
      const wrapper = await mountAsset({ assetCiType: undefined })
      wrapper.vm.$.setupState.currentAssetCiType = 5
      expect(wrapper.emitted('update:assetCiType')[0][0]).toBe(5)
      expect(wrapper.vm.$.setupState.isAssetTypeChangeConfirmVisible).toBe(false)
    })

    it('asks for confirmation instead of switching the asset type', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['name'] })
      wrapper.vm.$.setupState.currentAssetCiType = 6
      expect(wrapper.emitted('update:assetCiType')).toBeUndefined()
      expect(wrapper.vm.$.setupState.isAssetTypeChangeConfirmVisible).toBe(true)
    })

    it('resets identifiers and switches type once confirmed', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['name'] })
      const state = wrapper.vm.$.setupState
      state.currentAssetCiType = 6
      state.confirmAssetTypeChange()
      expect(wrapper.emitted('update:uniqueIdentifiers')[0][0]).toEqual([])
      expect(wrapper.emitted('update:assetCiType')[0][0]).toBe(6)
    })

    it('keeps the old type and selection when the change is declined', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['name'] })
      const state = wrapper.vm.$.setupState
      const keyBefore = state.assetTypePickerKey
      state.currentAssetCiType = 6
      state.revertAssetTypeChange()
      expect(wrapper.emitted('update:assetCiType')).toBeUndefined()
      expect(wrapper.emitted('update:uniqueIdentifiers')).toBeUndefined()
      expect(state.assetTypePickerKey).toBe(keyBefore + 1)
    })

    it('does not treat the hide that follows a confirmed change as a decline', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['name'] })
      const state = wrapper.vm.$.setupState
      state.currentAssetCiType = 6
      state.confirmAssetTypeChange()
      const keyAfterConfirm = state.assetTypePickerKey
      state.revertAssetTypeChange()
      expect(state.assetTypePickerKey).toBe(keyAfterConfirm)
    })

    it('does not clear identifiers when the import file type changes', async () => {
      const wrapper = await mountAsset({ uniqueIdentifiers: ['name'] })
      wrapper.vm.$.setupState.resetFormData()
      expect(wrapper.emitted('update:uniqueIdentifiers')).toBeUndefined()
    })
  })
})
