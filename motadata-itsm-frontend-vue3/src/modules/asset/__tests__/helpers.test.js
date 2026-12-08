import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock dependencies
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@/data/recursive', () => ({
  findValueObject: vi.fn(),
}))

vi.mock('lodash/maxBy', () => ({
  default: vi.fn((arr, fn) => {
    if (!arr || arr.length === 0) return undefined
    let max = arr[0]
    const iteratee = typeof fn === 'function' ? fn : (item) => item[fn]
    for (let i = 1; i < arr.length; i++) {
      if (iteratee(arr[i]) > iteratee(max)) {
        max = arr[i]
      }
    }
    return iteratee(max)
  }),
}))

// ============================================================
// 1. asset-custom-fields.js
// ============================================================
import {
  customFieldAttributesModuleName,
  customFieldAttributesTypePrefix,
  customFieldsForAllAssetType,
  customFieldForAssetType,
} from '../helpers/asset-custom-fields.js'

describe('asset-custom-fields', () => {
  describe('customFieldAttributesModuleName', () => {
    it('returns "cmdb" when moduleName is "cmdb"', () => {
      expect(customFieldAttributesModuleName('cmdb')).toBe('cmdb')
    })

    it('returns "asset" when moduleName is "asset"', () => {
      expect(customFieldAttributesModuleName('asset')).toBe('asset')
    })

    it('returns "asset" when moduleName is not "cmdb"', () => {
      expect(customFieldAttributesModuleName('other')).toBe('asset')
    })

    it('defaults to "asset" when no argument provided', () => {
      expect(customFieldAttributesModuleName()).toBe('asset')
    })
  })

  describe('customFieldAttributesTypePrefix', () => {
    it('returns "ci" when moduleName is "cmdb"', () => {
      expect(customFieldAttributesTypePrefix('cmdb')).toBe('ci')
    })

    it('returns "asset" when moduleName is "asset"', () => {
      expect(customFieldAttributesTypePrefix('asset')).toBe('asset')
    })

    it('returns "asset" when moduleName is not "cmdb"', () => {
      expect(customFieldAttributesTypePrefix('other')).toBe('asset')
    })

    it('defaults to "asset" when no argument provided', () => {
      expect(customFieldAttributesTypePrefix()).toBe('asset')
    })
  })

  describe('customFieldsForAllAssetType', () => {
    it('returns empty array when fields is null', () => {
      expect(customFieldsForAllAssetType(null, 'asset')).toEqual([])
    })

    it('returns empty array when fields is undefined', () => {
      expect(customFieldsForAllAssetType(undefined, 'asset')).toEqual([])
    })

    it('filters fields by model matching asset', () => {
      const fields = [
        { attributes: { model: 'asset', assetTypeId: undefined } },
        { attributes: { model: 'cmdb', ciTypeId: undefined } },
      ]
      const result = customFieldsForAllAssetType(fields, 'asset')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.model).toBe('asset')
    })

    it('filters fields by model matching cmdb', () => {
      const fields = [
        { attributes: { model: 'asset', assetTypeId: undefined } },
        { attributes: { model: 'cmdb', ciTypeId: undefined } },
      ]
      const result = customFieldsForAllAssetType(fields, 'cmdb')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.model).toBe('cmdb')
    })

    it('includes fields with no assetTypeId for asset model', () => {
      const fields = [
        { attributes: { model: 'asset' } },
        { attributes: { model: 'asset', assetTypeId: undefined } },
      ]
      const result = customFieldsForAllAssetType(fields, 'asset')
      expect(result).toHaveLength(2)
    })

    it('includes fields with assetTypeId set to "all"', () => {
      const fields = [{ attributes: { model: 'asset', assetTypeId: 'all' } }]
      const result = customFieldsForAllAssetType(fields, 'asset')
      expect(result).toHaveLength(1)
    })

    it('excludes fields with specific assetTypeId', () => {
      const fields = [{ attributes: { model: 'asset', assetTypeId: '123' } }]
      const result = customFieldsForAllAssetType(fields, 'asset')
      expect(result).toHaveLength(0)
    })

    it('uses ciTypeId prefix when model is cmdb', () => {
      const fields = [
        { attributes: { model: 'cmdb' } },
        { attributes: { model: 'cmdb', ciTypeId: 'all' } },
        { attributes: { model: 'cmdb', ciTypeId: '456' } },
      ]
      const result = customFieldsForAllAssetType(fields, 'cmdb')
      expect(result).toHaveLength(2)
    })

    it('defaults moduleName to asset', () => {
      const fields = [{ attributes: { model: 'asset' } }]
      const result = customFieldsForAllAssetType(fields)
      expect(result).toHaveLength(1)
    })
  })

  describe('customFieldForAssetType', () => {
    it('returns empty array when fields is null', () => {
      expect(customFieldForAssetType('asset', null, [])).toEqual([])
    })

    it('returns empty array when fields is undefined', () => {
      expect(customFieldForAssetType('asset', undefined, [])).toEqual([])
    })

    it('filters fields by model and assetTypeId matching given ids', () => {
      const fields = [
        { attributes: { model: 'asset', assetTypeId: '10' } },
        { attributes: { model: 'asset', assetTypeId: '20' } },
        { attributes: { model: 'asset', assetTypeId: '30' } },
      ]
      const result = customFieldForAssetType('asset', fields, [10, 20])
      expect(result).toHaveLength(2)
    })

    it('converts id to string for comparison', () => {
      const fields = [{ attributes: { model: 'asset', assetTypeId: '5' } }]
      const result = customFieldForAssetType('asset', fields, [5])
      expect(result).toHaveLength(1)
    })

    it('filters by propertyName when provided', () => {
      const fields = [
        {
          attributes: {
            model: 'asset',
            assetTypeId: '10',
            assetPropertyType: 'hardware',
          },
        },
        {
          attributes: {
            model: 'asset',
            assetTypeId: '10',
            assetPropertyType: 'software',
          },
        },
      ]
      const result = customFieldForAssetType('asset', fields, [10], 'hardware')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.assetPropertyType).toBe('hardware')
    })

    it('filters by componentName when provided and propertyName is not', () => {
      const fields = [
        {
          attributes: {
            model: 'asset',
            assetTypeId: '10',
            assetComponentType: 'disk',
          },
        },
        {
          attributes: {
            model: 'asset',
            assetTypeId: '10',
            assetComponentType: 'cpu',
          },
        },
      ]
      const result = customFieldForAssetType('asset', fields, [10], undefined, 'disk')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.assetComponentType).toBe('disk')
    })

    it('excludes fields with propertyType or componentType when neither filter is given', () => {
      const fields = [
        {
          attributes: {
            model: 'asset',
            assetTypeId: '10',
            assetPropertyType: 'hardware',
          },
        },
        {
          attributes: {
            model: 'asset',
            assetTypeId: '10',
            assetComponentType: 'disk',
          },
        },
        { attributes: { model: 'asset', assetTypeId: '10' } },
      ]
      const result = customFieldForAssetType('asset', fields, [10])
      expect(result).toHaveLength(1)
    })

    it('uses ci prefix for cmdb module', () => {
      const fields = [
        { attributes: { model: 'cmdb', ciTypeId: '10' } },
        { attributes: { model: 'cmdb', ciTypeId: '20' } },
      ]
      const result = customFieldForAssetType('cmdb', fields, [10])
      expect(result).toHaveLength(1)
    })

    it('filters cmdb fields with ciPropertyType', () => {
      const fields = [
        {
          attributes: {
            model: 'cmdb',
            ciTypeId: '10',
            ciPropertyType: 'network',
          },
        },
        {
          attributes: {
            model: 'cmdb',
            ciTypeId: '10',
            ciPropertyType: 'server',
          },
        },
      ]
      const result = customFieldForAssetType('cmdb', fields, [10], 'network')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.ciPropertyType).toBe('network')
    })

    it('filters cmdb fields with ciComponentType', () => {
      const fields = [
        {
          attributes: {
            model: 'cmdb',
            ciTypeId: '10',
            ciComponentType: 'ram',
          },
        },
      ]
      const result = customFieldForAssetType('cmdb', fields, [10], undefined, 'ram')
      expect(result).toHaveLength(1)
    })

    it('returns empty when assetTypeIds is empty', () => {
      const fields = [{ attributes: { model: 'asset', assetTypeId: '10' } }]
      const result = customFieldForAssetType('asset', fields, [])
      expect(result).toHaveLength(0)
    })

    it('excludes fields belonging to different model', () => {
      const fields = [{ attributes: { model: 'cmdb', ciTypeId: '10' } }]
      const result = customFieldForAssetType('asset', fields, [10])
      expect(result).toHaveLength(0)
    })
  })
})

// ============================================================
// 2. asset-type.js
// ============================================================
import {
  assetTypeRest,
  assetTypeModuleMap,
  getAssetTypeRestFromModule,
  getAssetTypeSystemName,
  isAvailableRDP,
} from '../helpers/asset-type.js'
import { findValueObject } from '@/data/recursive'

describe('asset-type', () => {
  describe('assetTypeRest', () => {
    it('maps HARDWARE to HardwareAssetRest', () => {
      expect(assetTypeRest.HARDWARE).toBe('HardwareAssetRest')
    })

    it('maps SOFTWARE to SoftwareAssetRest', () => {
      expect(assetTypeRest.SOFTWARE).toBe('SoftwareAssetRest')
    })

    it('maps NONIT to NonITAssetRest', () => {
      expect(assetTypeRest.NONIT).toBe('NonITAssetRest')
    })

    it('maps CONSUMABLE to ConsumableAssetRest', () => {
      expect(assetTypeRest.CONSUMABLE).toBe('ConsumableAssetRest')
    })

    it('maps CMDB to HardwareAssetRest', () => {
      expect(assetTypeRest.CMDB).toBe('HardwareAssetRest')
    })
  })

  describe('assetTypeModuleMap', () => {
    it('maps Hardware to HardwareAssetRest', () => {
      expect(assetTypeModuleMap['Hardware']).toBe('HardwareAssetRest')
    })

    it('maps Software to SoftwareAssetRest', () => {
      expect(assetTypeModuleMap['Software']).toBe('SoftwareAssetRest')
    })

    it('maps Non IT Assets to NonITAssetRest', () => {
      expect(assetTypeModuleMap['Non IT Assets']).toBe('NonITAssetRest')
    })

    it('maps Consumable Assets to ConsumableAssetRest', () => {
      expect(assetTypeModuleMap['Consumable Assets']).toBe('ConsumableAssetRest')
    })
  })

  describe('getAssetTypeRestFromModule', () => {
    it('maps asset_hardware to HardwareAssetRest', () => {
      expect(getAssetTypeRestFromModule['asset_hardware']).toBe('HardwareAssetRest')
    })

    it('maps asset_software to SoftwareAssetRest', () => {
      expect(getAssetTypeRestFromModule['asset_software']).toBe('SoftwareAssetRest')
    })

    it('maps asset_non_it to NonITAssetRest', () => {
      expect(getAssetTypeRestFromModule['asset_non_it']).toBe('NonITAssetRest')
    })

    it('maps asset_consumable to ConsumableAssetRest', () => {
      expect(getAssetTypeRestFromModule['asset_consumable']).toBe('ConsumableAssetRest')
    })

    it('returns undefined for unknown module', () => {
      expect(getAssetTypeRestFromModule['unknown']).toBeUndefined()
    })
  })

  describe('getAssetTypeSystemName', () => {
    it('maps asset_hardware to Hardware', () => {
      expect(getAssetTypeSystemName['asset_hardware']).toBe('Hardware')
    })

    it('maps asset_software to Software', () => {
      expect(getAssetTypeSystemName['asset_software']).toBe('Software')
    })

    it('maps asset_non_it to Non IT Assets', () => {
      expect(getAssetTypeSystemName['asset_non_it']).toBe('Non IT Assets')
    })

    it('maps asset_consumable to Consumable Assets', () => {
      expect(getAssetTypeSystemName['asset_consumable']).toBe('Consumable Assets')
    })

    it('maps hardware to Hardware', () => {
      expect(getAssetTypeSystemName['hardware']).toBe('Hardware')
    })

    it('maps software to Software', () => {
      expect(getAssetTypeSystemName['software']).toBe('Software')
    })

    it('maps non_it_asset to Non IT Assets', () => {
      expect(getAssetTypeSystemName['non_it_asset']).toBe('Non IT Assets')
    })

    it('maps consumable_asset to Consumable Assets', () => {
      expect(getAssetTypeSystemName['consumable_asset']).toBe('Consumable Assets')
    })

    it('maps computer to Computer', () => {
      expect(getAssetTypeSystemName['computer']).toBe('Computer')
    })

    it('maps snmp_devices to SNMP Devices', () => {
      expect(getAssetTypeSystemName['snmp_devices']).toBe('SNMP Devices')
    })

    it('maps os to OS', () => {
      expect(getAssetTypeSystemName['os']).toBe('OS')
    })

    it('maps windows_desktop to Windows Desktop', () => {
      expect(getAssetTypeSystemName['windows_desktop']).toBe('Windows Desktop')
    })

    it('maps windows_laptop to Windows Laptop', () => {
      expect(getAssetTypeSystemName['windows_laptop']).toBe('Windows Laptop')
    })

    it('maps windows_server to Windows Server', () => {
      expect(getAssetTypeSystemName['windows_server']).toBe('Windows Server')
    })

    it('maps linux_dasktop to Linux Desktop', () => {
      expect(getAssetTypeSystemName['linux_dasktop']).toBe('Linux Desktop')
    })

    it('maps linux_laptop to Linux Laptop', () => {
      expect(getAssetTypeSystemName['linux_laptop']).toBe('Linux Laptop')
    })

    it('maps mac_dasktop to Mac Desktop', () => {
      expect(getAssetTypeSystemName['mac_dasktop']).toBe('Mac Desktop')
    })

    it('maps mac_laptop to Mac Laptop', () => {
      expect(getAssetTypeSystemName['mac_laptop']).toBe('Mac Laptop')
    })

    it('maps server to Server', () => {
      expect(getAssetTypeSystemName['server']).toBe('Server')
    })

    it('maps desktops to Desktops', () => {
      expect(getAssetTypeSystemName['desktops']).toBe('Desktops')
    })

    it('maps laptops to Laptops', () => {
      expect(getAssetTypeSystemName['laptops']).toBe('Laptops')
    })

    it('maps chromebook_laptop to Chromebook Laptop', () => {
      expect(getAssetTypeSystemName['chromebook_laptop']).toBe('Chromebook Laptop')
    })

    it('maps hyper_v_server to HyperV Server', () => {
      expect(getAssetTypeSystemName['hyper_v_server']).toBe('HyperV Server')
    })

    it('returns undefined for unknown key', () => {
      expect(getAssetTypeSystemName['nonexistent']).toBeUndefined()
    })
  })

  describe('isAvailableRDP', () => {
    beforeEach(() => {
      vi.mocked(findValueObject).mockReset()
    })

    it('returns true for Windows Desktop systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Windows Desktop',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for Windows Laptop systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Windows Laptop',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for Windows Server systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Windows Server',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for Linux Desktop systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Linux Desktop',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for Linux Laptop systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Linux Laptop',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for Mac Desktop systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Mac Desktop',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for Mac Laptop systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Mac Laptop',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns true for HyperV Server systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'HyperV Server',
      })
      expect(isAvailableRDP([], 1)).toBe(true)
    })

    it('returns false for Computer systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Computer',
      })
      expect(isAvailableRDP([], 1)).toBe(false)
    })

    it('returns false for Server systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Server',
      })
      expect(isAvailableRDP([], 1)).toBe(false)
    })

    it('returns false for Hardware systemName', () => {
      vi.mocked(findValueObject).mockReturnValue({
        systemName: 'Hardware',
      })
      expect(isAvailableRDP([], 1)).toBe(false)
    })

    it('returns false when findValueObject returns empty object', () => {
      vi.mocked(findValueObject).mockReturnValue({})
      expect(isAvailableRDP([], 1)).toBe(false)
    })

    it('returns false when findValueObject returns undefined', () => {
      vi.mocked(findValueObject).mockReturnValue(undefined)
      expect(isAvailableRDP([], 1)).toBe(false)
    })

    it('passes assetTypes and assetTypeId to findValueObject', () => {
      const assetTypes = [{ id: 1, systemName: 'test' }]
      vi.mocked(findValueObject).mockReturnValue({})
      isAvailableRDP(assetTypes, 42)
      expect(findValueObject).toHaveBeenCalledWith(assetTypes, 42)
    })
  })
})

// ============================================================
// 3. option-map.js
// ============================================================
import {
  osArchitectureOptions,
  pcSystemTypeOptions,
  deviceStatusOptions,
  driveTypeOptions,
  booleanOptions,
  pointingTypeOptions,
  connectionStatusOptions,
  activationStatusOptions,
  userAccountTypeOptions,
  scopeOptions,
  memoryTypeOptions,
  varianceHistoryStatusOptions,
  assetConditionOptions,
  softwareUninstallationTaskStatusOptions,
  mobileDeviceTypeOptions,
  usbComponentStatusOptions,
  allocationStatusOptions,
  minQualntityTypeOptins,
  locationPreferenceOptions,
  enableGeolocationOptions,
  fileServerBuildHistoryStatusOptions,
} from '../helpers/option-map.js'

describe('option-map', () => {
  describe('osArchitectureOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(osArchitectureOptions())).toBe(true)
    })

    it('returns 3 options', () => {
      expect(osArchitectureOptions()).toHaveLength(3)
    })

    it('each option has text and key properties', () => {
      osArchitectureOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('contains 64 BIT option', () => {
      expect(osArchitectureOptions()).toContainEqual({
        text: '64 BIT',
        key: 'bit_64',
      })
    })

    it('contains 32 BIT option', () => {
      expect(osArchitectureOptions()).toContainEqual({
        text: '32 BIT',
        key: 'bit_32',
      })
    })

    it('contains ARM64 option', () => {
      expect(osArchitectureOptions()).toContainEqual({
        text: 'ARM64',
        key: 'arm64',
      })
    })

    it('returns a new array each time', () => {
      const a = osArchitectureOptions()
      const b = osArchitectureOptions()
      expect(a).not.toBe(b)
      expect(a).toEqual(b)
    })
  })

  describe('pcSystemTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(pcSystemTypeOptions())).toBe(true)
    })

    it('returns 9 options', () => {
      expect(pcSystemTypeOptions()).toHaveLength(9)
    })

    it('each option has text and key properties', () => {
      pcSystemTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = pcSystemTypeOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('deviceStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(deviceStatusOptions())).toBe(true)
    })

    it('returns 14 options', () => {
      expect(deviceStatusOptions()).toHaveLength(14)
    })

    it('each option has text and key properties', () => {
      deviceStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = deviceStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('driveTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(driveTypeOptions())).toBe(true)
    })

    it('returns 7 options', () => {
      expect(driveTypeOptions()).toHaveLength(7)
    })

    it('each option has text and key properties', () => {
      driveTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = driveTypeOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('booleanOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(booleanOptions())).toBe(true)
    })

    it('returns 2 options', () => {
      expect(booleanOptions()).toHaveLength(2)
    })

    it('each option has text and key properties', () => {
      booleanOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('has true and false as keys', () => {
      const keys = booleanOptions().map((o) => o.key)
      expect(keys).toContain(true)
      expect(keys).toContain(false)
    })

    it('uses translated text for yes/no', () => {
      const opts = booleanOptions()
      // mocked translator returns key as-is
      expect(opts[0].text).toBe('yes')
      expect(opts[1].text).toBe('no')
    })
  })

  describe('pointingTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(pointingTypeOptions())).toBe(true)
    })

    it('returns 9 options', () => {
      expect(pointingTypeOptions()).toHaveLength(9)
    })

    it('each option has text and key properties', () => {
      pointingTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = pointingTypeOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('connectionStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(connectionStatusOptions())).toBe(true)
    })

    it('returns 13 options', () => {
      expect(connectionStatusOptions()).toHaveLength(13)
    })

    it('each option has text and key properties', () => {
      connectionStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = connectionStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('activationStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(activationStatusOptions())).toBe(true)
    })

    it('returns 7 options', () => {
      expect(activationStatusOptions()).toHaveLength(7)
    })

    it('each option has text and key properties', () => {
      activationStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = activationStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('userAccountTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(userAccountTypeOptions())).toBe(true)
    })

    it('returns 5 options', () => {
      expect(userAccountTypeOptions()).toHaveLength(5)
    })

    it('each option has text and key properties', () => {
      userAccountTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = userAccountTypeOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('scopeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(scopeOptions())).toBe(true)
    })

    it('returns 5 options', () => {
      expect(scopeOptions()).toHaveLength(5)
    })

    it('each option has text, key, and singleValueSelection properties', () => {
      scopeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
        expect(opt).toHaveProperty('singleValueSelection')
        expect(opt.singleValueSelection).toBe(true)
      })
    })

    it('all keys are unique', () => {
      const keys = scopeOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('uses translated text values', () => {
      const opts = scopeOptions()
      expect(opts[0].text).toBe('global_access')
      expect(opts[1].text).toBe('group_access')
      expect(opts[2].text).toBe('restricted')
      expect(opts[3].text).toBe('global_restricted')
      expect(opts[4].text).toBe('custom')
    })
  })

  describe('memoryTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(memoryTypeOptions())).toBe(true)
    })

    it('returns 27 options', () => {
      expect(memoryTypeOptions()).toHaveLength(27)
    })

    it('each option has text and key properties', () => {
      memoryTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = memoryTypeOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('varianceHistoryStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(varianceHistoryStatusOptions())).toBe(true)
    })

    it('returns 4 options', () => {
      expect(varianceHistoryStatusOptions()).toHaveLength(4)
    })

    it('each option has text and key properties', () => {
      varianceHistoryStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = varianceHistoryStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('assetConditionOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(assetConditionOptions())).toBe(true)
    })

    it('returns 4 options', () => {
      expect(assetConditionOptions()).toHaveLength(4)
    })

    it('each option has text and key properties', () => {
      assetConditionOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = assetConditionOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('softwareUninstallationTaskStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(softwareUninstallationTaskStatusOptions())).toBe(true)
    })

    it('returns 4 options', () => {
      expect(softwareUninstallationTaskStatusOptions()).toHaveLength(4)
    })

    it('each option has text and key properties', () => {
      softwareUninstallationTaskStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = softwareUninstallationTaskStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('mobileDeviceTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(mobileDeviceTypeOptions())).toBe(true)
    })

    it('returns 2 options', () => {
      expect(mobileDeviceTypeOptions()).toHaveLength(2)
    })

    it('each option has text and key properties', () => {
      mobileDeviceTypeOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('uses translated text values', () => {
      const opts = mobileDeviceTypeOptions()
      expect(opts[0].text).toBe('smartphone')
      expect(opts[1].text).toBe('tablet')
    })
  })

  describe('usbComponentStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(usbComponentStatusOptions())).toBe(true)
    })

    it('returns 15 options', () => {
      expect(usbComponentStatusOptions()).toHaveLength(15)
    })

    it('each option has text and key properties', () => {
      usbComponentStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = usbComponentStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('allocationStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(allocationStatusOptions())).toBe(true)
    })

    it('returns 5 options', () => {
      expect(allocationStatusOptions()).toHaveLength(5)
    })

    it('each option has text and key properties', () => {
      allocationStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = allocationStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })

  describe('minQualntityTypeOptins', () => {
    it('returns an array', () => {
      expect(Array.isArray(minQualntityTypeOptins())).toBe(true)
    })

    it('returns 2 options', () => {
      expect(minQualntityTypeOptins()).toHaveLength(2)
    })

    it('each option has text and key properties', () => {
      minQualntityTypeOptins().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('uses translated text values', () => {
      const opts = minQualntityTypeOptins()
      expect(opts[0].text).toBe('unit')
      expect(opts[1].text).toBe('percentage')
    })
  })

  describe('locationPreferenceOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(locationPreferenceOptions())).toBe(true)
    })

    it('returns 2 options', () => {
      expect(locationPreferenceOptions()).toHaveLength(2)
    })

    it('each option has text and value properties', () => {
      locationPreferenceOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('value')
      })
    })

    it('uses translated text values', () => {
      const opts = locationPreferenceOptions()
      expect(opts[0].text).toBe('default')
      expect(opts[1].text).toBe('live_location')
    })

    it('has correct value properties', () => {
      const opts = locationPreferenceOptions()
      expect(opts[0].value).toBe('default')
      expect(opts[1].value).toBe('live_location')
    })
  })

  describe('enableGeolocationOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(enableGeolocationOptions())).toBe(true)
    })

    it('returns 2 options', () => {
      expect(enableGeolocationOptions()).toHaveLength(2)
    })

    it('each option has text and value properties', () => {
      enableGeolocationOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('value')
      })
    })

    it('has boolean value properties', () => {
      const opts = enableGeolocationOptions()
      expect(opts[0].value).toBe(true)
      expect(opts[1].value).toBe(false)
    })

    it('uses translated text values', () => {
      const opts = enableGeolocationOptions()
      expect(opts[0].text).toBe('yes')
      expect(opts[1].text).toBe('no')
    })
  })

  describe('fileServerBuildHistoryStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(fileServerBuildHistoryStatusOptions())).toBe(true)
    })

    it('returns 6 options', () => {
      expect(fileServerBuildHistoryStatusOptions()).toHaveLength(6)
    })

    it('each option has text and key properties', () => {
      fileServerBuildHistoryStatusOptions().forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt).toHaveProperty('key')
      })
    })

    it('all keys are unique', () => {
      const keys = fileServerBuildHistoryStatusOptions().map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('uses translated text values', () => {
      const opts = fileServerBuildHistoryStatusOptions()
      expect(opts[0].text).toBe('upgrade_request_received')
      expect(opts[1].text).toBe('build_download_in_progress')
      expect(opts[2].text).toBe('waiting_for_tasks_to_complete')
      expect(opts[3].text).toBe('upgrade_in_progress')
      expect(opts[4].text).toBe('upgraded_successfully')
      expect(opts[5].text).toBe('failed')
    })
  })
})

// ============================================================
// 4. table-columns.js
// ============================================================
import { getAvailableColumnsForTable } from '../helpers/table-columns.js'

describe('table-columns', () => {
  describe('getAvailableColumnsForTable', () => {
    it('returns a frozen array', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      expect(Object.isFrozen(result)).toBe(true)
    })

    it('returns an array of column objects', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBeGreaterThan(0)
    })

    it('each column has required properties', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      result.forEach((col) => {
        expect(col).toHaveProperty('name')
        expect(col).toHaveProperty('key')
        expect(col).toHaveProperty('order')
      })
    })

    it('filters columns for ASSET_HARDWARE module', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      // HARDWARE-only columns should exist (e.g. agentName)
      const agentCol = result.find((c) => c.key === 'agentName')
      expect(agentCol).toBeDefined()
      // SOFTWARE-only columns should not exist (e.g. version)
      const versionCol = result.find((c) => c.key === 'version')
      expect(versionCol).toBeUndefined()
    })

    it('filters columns for ASSET_SOFTWARE module', () => {
      const result = getAvailableColumnsForTable('asset_software', [])
      // SOFTWARE-specific columns should exist
      const versionCol = result.find((c) => c.key === 'version')
      expect(versionCol).toBeDefined()
      const swTypeCol = result.find((c) => c.key === 'swTypeId')
      expect(swTypeCol).toBeDefined()
      const swCatCol = result.find((c) => c.key === 'swCategoryId')
      expect(swCatCol).toBeDefined()
      // HARDWARE-only columns should not exist
      const agentCol = result.find((c) => c.key === 'agentName')
      expect(agentCol).toBeUndefined()
    })

    it('filters columns for ASSET_NON_IT module', () => {
      const result = getAvailableColumnsForTable('asset_non_it', [])
      // NON_IT has statusId
      const statusCol = result.find((c) => c.key === 'statusId')
      expect(statusCol).toBeDefined()
      // NON_IT should not have software-specific columns
      const versionCol = result.find((c) => c.key === 'version')
      expect(versionCol).toBeUndefined()
      // NON_IT has its own property group columns
      const nonItAuditDate = result.find((c) => c.key === 'NonITPropertyGroup.auditDate')
      expect(nonItAuditDate).toBeDefined()
    })

    it('filters columns for ASSET_CONSUMABLE module', () => {
      const result = getAvailableColumnsForTable('asset_consumable', [])
      // CONSUMABLE has availableQuantity
      const availQty = result.find((c) => c.key === 'availableQuantity')
      expect(availQty).toBeDefined()
      // CONSUMABLE should not have statusId
      const statusCol = result.find((c) => c.key === 'statusId')
      expect(statusCol).toBeUndefined()
    })

    it('filters columns for CMDB module', () => {
      const result = getAvailableColumnsForTable('cmdb', [])
      // CMDB has ciName, ciDisplayName, ciTypeId, ciStatusId
      const ciNameCol = result.find((c) => c.key === 'ciName')
      expect(ciNameCol).toBeDefined()
      const ciDisplayNameCol = result.find((c) => c.key === 'ciDisplayName')
      expect(ciDisplayNameCol).toBeDefined()
      const ciTypeCol = result.find((c) => c.key === 'ciTypeId')
      expect(ciTypeCol).toBeDefined()
      const ciStatusCol = result.find((c) => c.key === 'ciStatusId')
      expect(ciStatusCol).toBeDefined()
      // CMDB should not have asset-specific name/displayName
      const nameCol = result.find((c) => c.key === 'name')
      expect(nameCol).toBeUndefined()
    })

    it('returns empty default columns for unknown module', () => {
      const result = getAvailableColumnsForTable('unknown_module', [])
      expect(result).toHaveLength(0)
    })

    it('appends custom field columns', () => {
      const customFields = [
        { id: 100, title: 'Custom Field 1', inputType: 'text', type: 'text' },
        {
          id: 200,
          title: 'Custom Field 2',
          inputType: 'datetime',
          type: 'datetime',
        },
      ]
      const result = getAvailableColumnsForTable('asset_hardware', customFields)
      const cf1 = result.find((c) => c.key === '100')
      const cf2 = result.find((c) => c.key === '200')
      expect(cf1).toBeDefined()
      expect(cf1.name).toBe('Custom Field 1')
      expect(cf1.default).toBe(false)
      expect(cf1.fieldType).toBe('text')
      expect(cf2).toBeDefined()
      expect(cf2.name).toBe('Custom Field 2')
      expect(cf2.width).toBe('220px')
    })

    it('handles custom fields with assetCiTypeName', () => {
      const customFields = [
        {
          id: 300,
          title: 'Field With Type',
          assetCiTypeName: 'Computer',
          inputType: 'text',
          type: 'text',
        },
      ]
      const result = getAvailableColumnsForTable('asset_hardware', customFields)
      const cf = result.find((c) => c.key === '300')
      expect(cf).toBeDefined()
      expect(cf.name).toBe('Field With Type (Computer)')
    })

    it('handles custom fields with type dependent', () => {
      const tree = { id: 1, name: 'root', children: [] }
      const customFields = [
        {
          id: 400,
          title: 'Dependent Field',
          inputType: 'dependent',
          type: 'dependent',
          tree,
        },
      ]
      const result = getAvailableColumnsForTable('asset_hardware', customFields)
      const cf = result.find((c) => c.key === '400')
      expect(cf).toBeDefined()
      expect(cf.tree).toBe(tree)
    })

    it('sets text-ellipsis class on custom field columns', () => {
      const customFields = [{ id: 500, title: 'Test', inputType: 'text', type: 'text' }]
      const result = getAvailableColumnsForTable('asset_hardware', customFields)
      const cf = result.find((c) => c.key === '500')
      expect(cf.class).toBe('text-ellipsis')
    })

    it('custom field columns have incrementing order', () => {
      const customFields = [
        { id: 101, title: 'CF1', inputType: 'text', type: 'text' },
        { id: 102, title: 'CF2', inputType: 'text', type: 'text' },
        { id: 103, title: 'CF3', inputType: 'text', type: 'text' },
      ]
      const result = getAvailableColumnsForTable('asset_hardware', customFields)
      const cf1 = result.find((c) => c.key === '101')
      const cf2 = result.find((c) => c.key === '102')
      const cf3 = result.find((c) => c.key === '103')
      expect(cf2.order).toBe(cf1.order + 1)
      expect(cf3.order).toBe(cf2.order + 1)
    })

    it('HARDWARE columns include common columns like createdById', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const createdByCol = result.find((c) => c.key === 'createdById')
      expect(createdByCol).toBeDefined()
    })

    it('HARDWARE columns include ipAddress', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const ipCol = result.find((c) => c.key === 'ipAddress')
      expect(ipCol).toBeDefined()
    })

    it('HARDWARE columns include hostName', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const hostCol = result.find((c) => c.key === 'hostName')
      expect(hostCol).toBeDefined()
    })

    it('HARDWARE columns include HardwarePropertyGroup columns', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const auditDateCol = result.find((c) => c.key === 'HardwarePropertyGroup.auditDate')
      expect(auditDateCol).toBeDefined()
      const serialCol = result.find((c) => c.key === 'HardwarePropertyGroup.serialNumber')
      expect(serialCol).toBeDefined()
    })

    it('HARDWARE columns include ComputerPropertyGroup columns', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const osVersionCol = result.find((c) => c.key === 'ComputerPropertyGroup.osVersion')
      expect(osVersionCol).toBeDefined()
    })

    it('SOFTWARE columns include EOSL columns', () => {
      const result = getAvailableColumnsForTable('asset_software', [])
      const eoslCol = result.find((c) => c.key === 'EoslPropertyGroup.eoslStatus')
      expect(eoslCol).toBeDefined()
      const releaseDateCol = result.find((c) => c.key === 'EoslPropertyGroup.releaseDate')
      expect(releaseDateCol).toBeDefined()
    })

    it('default columns have correct default value', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const nameCol = result.find((c) => c.key === 'name')
      expect(nameCol.default).toBe(true)
      expect(nameCol.disabled).toBe(true)
    })

    it('sortable columns have sortable property', () => {
      const result = getAvailableColumnsForTable('asset_hardware', [])
      const nameCol = result.find((c) => c.key === 'name')
      expect(nameCol.sortable).toBe(true)
    })
  })
})

// ============================================================
// 5. config.js
// ============================================================
import config from '../config.js'

describe('config', () => {
  it('exports an object', () => {
    expect(typeof config).toBe('object')
  })

  it('has name property set to "asset"', () => {
    expect(config.name).toBe('asset')
  })

  it('has translationKey property set to "asset-module"', () => {
    expect(config.translationKey).toBe('asset-module')
  })

  it('has routePrefix property set to "asset"', () => {
    expect(config.routePrefix).toBe('asset')
  })

  it('has routeNamePrefix property set to "asset"', () => {
    expect(config.routeNamePrefix).toBe('asset')
  })

  it('has directRoutesAvailable property set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('contains exactly the expected keys', () => {
    const keys = Object.keys(config)
    expect(keys).toEqual(
      expect.arrayContaining([
        'name',
        'translationKey',
        'routePrefix',
        'routeNamePrefix',
        'directRoutesAvailable',
      ])
    )
    expect(keys).toHaveLength(5)
  })
})
