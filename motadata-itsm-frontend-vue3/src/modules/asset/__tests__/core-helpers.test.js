import { describe, it, expect, vi } from 'vitest'

// ---- mocks ----
vi.mock('@constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key, count) => (count !== undefined ? `${key}(${count})` : key),
  getModuleTranslator: () => (key) => `mod:${key}`,
  getModulePluaralTranslator: () => (key) => `modp:${key}`,
}))

import { findValueObject } from '@/data/recursive'

vi.mock('@/data/recursive', () => ({
  findValueObject: vi.fn(),
}))

vi.mock('lodash/maxBy', () => ({
  default: vi.fn((arr, fn) => {
    if (!arr.length) return undefined
    return arr.reduce((max, item) => {
      const val = typeof fn === 'function' ? fn(item) : item[fn]
      const maxVal = typeof fn === 'function' ? fn(max) : max[fn]
      return val > maxVal ? item : max
    })
  }),
}))

// Mock all property-fields and component-fields
vi.mock('../helpers/property-fields/hardware-property-field-map', () => ({
  hardwareProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/nonit-property-field-map', () => ({
  nonitPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/computer-property-field-map', () => ({
  ComputerProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/firewall-property-field-map', () => ({
  firewallProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/snmp-property-field-map', () => ({
  snmpProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/storage-property-field-map', () => ({
  storageProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/ups-property-field-map', () => ({
  upsProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/mobile-device-property-field-map', () => ({
  mobileDeviceProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/rack-property-field-map', () => ({
  rackProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/software-property-field-map', () => ({
  softwareProperyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/cloud-property-group-field-map', () => ({
  cloudPropertyGroupFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/application-property-field-map', () => ({
  applicationPropertyGroupFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/vm-instance-property-group-field-map', () => ({
  vmInstancePropertyGroupFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/database-property-group-field-map', () => ({
  databasePropertyGroupFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/nutanix-host-property-field-map', () => ({
  NutanixHostPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/nutanix-vm-property-field-map', () => ({
  NutanixVmPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/nutanix-cluster-property-field-map', () => ({
  NutanixClusterPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/nutanix-storage-pool-field-map', () => ({
  NutanixStoragePoolPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/nutanix-storage-container-field-map', () => ({
  NutanixStorageContainerPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/property-fields/running-processes-field-map', () => ({
  runningProcessesFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/keyboard-component-field-map', () => ({
  keyboardComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/monitor-component-field-map', () => ({
  monitorComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/pointing-device-component-field-map', () => ({
  pointingDeviceComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/shared-folder-component-field-map', () => ({
  sharedFolderComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/usb-hub-component-field-map', () => ({
  usbHubComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/usb-component-field-map', () => ({
  usbComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/motherboard-component-field-map', () => ({
  motherBoardComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/physical-disk-component-field-map', () => ({
  physicalDiskComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/ram-component-field-map', () => ({
  ramComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/snmp-interface-component-field-map', () => ({
  snmpInterfaceComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/os-component-field-map', () => ({
  osComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/user-component-field-map', () => ({
  userComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/logical-disk-component-field-map', () => ({
  logicalDiskComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/network-adapter-component-field-map', () => ({
  networkAdapterComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/processor-component-field-map', () => ({
  processorComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/computer-system-component-field-map', () => ({
  computerSystemComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/software-component-field-map', () => ({
  softwareComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/bios-component-field-map', () => ({
  biosComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-device-system-component-field-map', () => ({
  mobileDeviceSystemComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-device-os-component-field-map', () => ({
  mobileDeviceOsComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-device-network-component-field-map', () => ({
  mobileDeviceNetworkComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-device-sim-component-field-map', () => ({
  mobileDeviceSimComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-device-ram-component-field-map', () => ({
  mobileDeviceRamComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-device-external-memory-component-field-map', () => ({
  mobileDeviceExternalMemoryComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/mobile-application-component-field-map', () => ({
  mobileApplicationComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/cloud-instance-details-component-field-map', () => ({
  cloudInstanceDetailsComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/cloud-security-details-component-field-map', () => ({
  cloudSecurityDetailsComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/cloud-database-component-field-map', () => ({
  cloudDatabseComponentFieldMap: () => ({}),
}))
vi.mock('../helpers/component-fields/storage-bucket-component-field-map', () => ({
  storageBucketComponentFeildMap: () => ({}),
}))
vi.mock('../helpers/related-entities-fields/related-host-tab-field-map', () => ({
  hostTabPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/related-entities-fields/related-virtual-machine-tab-field-map', () => ({
  virtualMachineTabPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/related-entities-fields/related-storage-container-tab-field-map', () => ({
  storageContainerTabPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/related-entities-fields/related-storage-pool-tab-field-map', () => ({
  storagePoolTabPropertyFieldMap: () => ({}),
}))
vi.mock('../helpers/related-entities-fields/related-cluster-tab-field-map', () => ({
  clusterTabPropertyFieldMap: () => ({}),
}))

// ---- imports ----
import {
  SOFTWARE_COMPONENT,
  USER_COMPONENT,
  COMPUTER_PROPERTY_GROUP,
  MOBILE_DEVICE_PROPERTY_GROUP,
  APPLICATION_PROPERTY_GROUP,
  MOBILE_APPLICATION_COMPONENT,
  STORAGE_BUCKET_COMPONENT,
  CLOUD_DATABASE_COMPONENT,
  PROCESS_COMPONENT,
  assetPropertyMap,
  assetComponentMap,
  listOfRelatedEntitiesMap,
  assetComponentTypeMap,
  propertyComponentFieldMap,
} from '../helpers/asset'

import {
  assetTypeRest,
  assetTypeModuleMap,
  getAssetTypeRestFromModule,
  getAssetTypeSystemName,
  isAvailableRDP,
} from '../helpers/asset-type'

import { getAvailableColumnsForTable } from '../helpers/table-columns'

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
} from '../helpers/option-map'

// ===========================================================================
// helpers/asset.js — Constants
// ===========================================================================
describe('asset.js constants', () => {
  it('exports expected constant strings', () => {
    expect(SOFTWARE_COMPONENT).toBe('software_component')
    expect(USER_COMPONENT).toBe('user_component')
    expect(COMPUTER_PROPERTY_GROUP).toBe('computer_property_group')
    expect(MOBILE_DEVICE_PROPERTY_GROUP).toBe('mobile_device_property_group')
    expect(APPLICATION_PROPERTY_GROUP).toBe('application_property_group')
    expect(MOBILE_APPLICATION_COMPONENT).toBe('mobile_application_component')
    expect(STORAGE_BUCKET_COMPONENT).toBe('storage_bucket_component')
    expect(CLOUD_DATABASE_COMPONENT).toBe('cloud_database_component')
    expect(PROCESS_COMPONENT).toBe('process_component')
  })
})

// ===========================================================================
// helpers/asset.js — Maps
// ===========================================================================
describe('assetPropertyMap', () => {
  it('returns object with all property groups', () => {
    const map = assetPropertyMap()
    expect(map).toHaveProperty('computer_property_group')
    expect(map).toHaveProperty('hardware_property_group')
    expect(map).toHaveProperty('software_property_group')
    expect(map).toHaveProperty('nutanix_cluster_property_group')
    expect(Object.keys(map).length).toBeGreaterThanOrEqual(19)
  })
})

describe('assetComponentMap', () => {
  it('returns object with all component types', () => {
    const map = assetComponentMap()
    expect(map).toHaveProperty('os_component')
    expect(map).toHaveProperty('bios_component')
    expect(map).toHaveProperty('software_component')
    expect(map).toHaveProperty('process_component')
    expect(Object.keys(map).length).toBeGreaterThanOrEqual(28)
  })
})

describe('listOfRelatedEntitiesMap', () => {
  it('returns object with related entity tabs', () => {
    const map = listOfRelatedEntitiesMap()
    expect(map).toHaveProperty('host_tab')
    expect(map).toHaveProperty('virtual_machine')
    expect(map).toHaveProperty('storage_pool')
    expect(map).toHaveProperty('storage_container')
    expect(map).toHaveProperty('clusters_tab')
  })
})

describe('assetComponentTypeMap', () => {
  it('maps component types to REST class names', () => {
    const map = assetComponentTypeMap()
    expect(map.bios_component).toBe('BiosComponentRest')
    expect(map.os_component).toBe('OsComponentRest')
    expect(map.software_component).toBe('SoftwareComponentRest')
    expect(map.host_tab).toBe('NutanixHostPropertyGroup')
    expect(Object.keys(map).length).toBeGreaterThanOrEqual(30)
  })
})

describe('propertyComponentFieldMap', () => {
  it('returns merged object from all field maps', () => {
    const map = propertyComponentFieldMap()
    expect(typeof map).toBe('object')
  })
})

// ===========================================================================
// helpers/asset-type.js
// ===========================================================================
describe('assetTypeRest', () => {
  it('maps asset types to REST class names', () => {
    expect(assetTypeRest.HARDWARE).toBe('HardwareAssetRest')
    expect(assetTypeRest.SOFTWARE).toBe('SoftwareAssetRest')
    expect(assetTypeRest.NONIT).toBe('NonITAssetRest')
    expect(assetTypeRest.CONSUMABLE).toBe('ConsumableAssetRest')
    expect(assetTypeRest.CMDB).toBe('HardwareAssetRest')
  })
})

describe('assetTypeModuleMap', () => {
  it('maps systemName to REST class names', () => {
    expect(assetTypeModuleMap.Hardware).toBe('HardwareAssetRest')
    expect(assetTypeModuleMap.Software).toBe('SoftwareAssetRest')
    expect(assetTypeModuleMap['Non IT Assets']).toBe('NonITAssetRest')
    expect(assetTypeModuleMap['Consumable Assets']).toBe('ConsumableAssetRest')
  })
})

describe('getAssetTypeRestFromModule', () => {
  it('maps module constants to REST class names', () => {
    expect(getAssetTypeRestFromModule.asset_hardware).toBe('HardwareAssetRest')
    expect(getAssetTypeRestFromModule.asset_software).toBe('SoftwareAssetRest')
  })
})

describe('getAssetTypeSystemName', () => {
  it('maps module names to system names', () => {
    expect(getAssetTypeSystemName.asset_hardware).toBe('Hardware')
    expect(getAssetTypeSystemName.asset_software).toBe('Software')
    expect(getAssetTypeSystemName.hardware).toBe('Hardware')
    expect(getAssetTypeSystemName.windows_desktop).toBe('Windows Desktop')
    expect(getAssetTypeSystemName.hyper_v_server).toBe('HyperV Server')
  })
})

describe('isAvailableRDP', () => {
  it('returns true for RDP-capable asset types', () => {
    findValueObject.mockReturnValue({ systemName: 'Windows Desktop' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns true for Linux Desktop', () => {
    findValueObject.mockReturnValue({ systemName: 'Linux Desktop' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns true for Mac Desktop', () => {
    findValueObject.mockReturnValue({ systemName: 'Mac Desktop' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns true for HyperV Server', () => {
    findValueObject.mockReturnValue({ systemName: 'HyperV Server' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns false for non-RDP asset types', () => {
    findValueObject.mockReturnValue({ systemName: 'Printer' })
    expect(isAvailableRDP([], 1)).toBe(false)
  })

  it('returns false when item not found', () => {
    findValueObject.mockReturnValue(undefined)
    expect(isAvailableRDP([], 1)).toBe(false)
  })

  it('returns false when systemName is absent', () => {
    findValueObject.mockReturnValue({})
    expect(isAvailableRDP([], 1)).toBe(false)
  })

  it('returns true for Windows Laptop', () => {
    findValueObject.mockReturnValue({ systemName: 'Windows Laptop' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns true for Windows Server', () => {
    findValueObject.mockReturnValue({ systemName: 'Windows Server' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns true for Linux Laptop', () => {
    findValueObject.mockReturnValue({ systemName: 'Linux Laptop' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns true for Mac Laptop', () => {
    findValueObject.mockReturnValue({ systemName: 'Mac Laptop' })
    expect(isAvailableRDP([], 1)).toBe(true)
  })

  it('returns false for Server type', () => {
    findValueObject.mockReturnValue({ systemName: 'Server' })
    expect(isAvailableRDP([], 1)).toBe(false)
  })

  it('returns false for Desktops type', () => {
    findValueObject.mockReturnValue({ systemName: 'Desktops' })
    expect(isAvailableRDP([], 1)).toBe(false)
  })

  it('passes assetTypes and assetTypeId to findValueObject', () => {
    const mockTypes = [{ id: 1, systemName: 'Hardware' }]
    findValueObject.mockReturnValue({ systemName: 'Windows Desktop' })
    isAvailableRDP(mockTypes, 42)
    expect(findValueObject).toHaveBeenCalledWith(mockTypes, 42)
  })
})

// ===========================================================================
// helpers/table-columns.js
// ===========================================================================
describe('getAvailableColumnsForTable', () => {
  it('returns frozen array of columns for asset_hardware', () => {
    const columns = getAvailableColumnsForTable('asset_hardware', [])
    expect(Array.isArray(columns)).toBe(true)
    expect(Object.isFrozen(columns)).toBe(true)
    expect(columns.length).toBeGreaterThan(0)
  })

  it('filters columns by moduleName', () => {
    const hwColumns = getAvailableColumnsForTable('asset_hardware', [])
    const swColumns = getAvailableColumnsForTable('asset_software', [])
    // hardware has ip_address column, software does not
    const hwHasIp = hwColumns.some((c) => c.key === 'ipAddress')
    const swHasIp = swColumns.some((c) => c.key === 'ipAddress')
    expect(hwHasIp).toBe(true)
    expect(swHasIp).toBe(false)
  })

  it('includes CMDB-specific columns for cmdb module', () => {
    const columns = getAvailableColumnsForTable('cmdb', [])
    const hasCiName = columns.some((c) => c.key === 'ciName')
    const hasCiType = columns.some((c) => c.key === 'ciTypeId')
    expect(hasCiName).toBe(true)
    expect(hasCiType).toBe(true)
  })

  // Improvement 42500 — Vendor system field
  it('offers opt-in vendorId column for hardware, software and non-IT', () => {
    ;['asset_hardware', 'asset_software', 'asset_non_it'].forEach((moduleName) => {
      const col = getAvailableColumnsForTable(moduleName, []).find((c) => c.key === 'vendorId')
      expect(col).toBeDefined()
      expect(col.default).toBe(false)
      expect(col.sortable).toBe(false)
    })
  })

  it('does not offer vendorId column for consumable or cmdb', () => {
    ;['asset_consumable', 'cmdb'].forEach((moduleName) => {
      const col = getAvailableColumnsForTable(moduleName, []).find((c) => c.key === 'vendorId')
      expect(col).toBeUndefined()
    })
  })

  it('does not include asset name column for cmdb', () => {
    const columns = getAvailableColumnsForTable('cmdb', [])
    const hasAssetName = columns.some((c) => c.key === 'name')
    expect(hasAssetName).toBe(false)
  })

  it('appends custom field columns', () => {
    const customFields = [
      { id: 100, title: 'Custom Field 1', inputType: 'text', type: 'text' },
      {
        id: 101,
        title: 'Custom Date',
        inputType: 'datetime',
        type: 'datetime',
      },
    ]
    const columns = getAvailableColumnsForTable('asset_hardware', customFields)
    const customCol = columns.find((c) => c.key === '100')
    expect(customCol).toBeDefined()
    expect(customCol.name).toBe('Custom Field 1')
    expect(customCol.default).toBe(false)

    const dateCol = columns.find((c) => c.key === '101')
    expect(dateCol.width).toBe('220px')
  })

  it('includes assetCiTypeName in column name when present', () => {
    const customFields = [
      {
        id: 200,
        title: 'My Field',
        assetCiTypeName: 'Hardware',
        inputType: 'text',
        type: 'text',
      },
    ]
    const columns = getAvailableColumnsForTable('asset_hardware', customFields)
    const col = columns.find((c) => c.key === '200')
    expect(col.name).toBe('My Field (Hardware)')
  })

  it('includes tree property for dependent custom fields', () => {
    const customFields = [
      {
        id: 300,
        title: 'Dependent',
        inputType: 'dependent',
        type: 'dependent',
        tree: [{ id: 1, children: [] }],
      },
    ]
    const columns = getAvailableColumnsForTable('asset_hardware', customFields)
    const col = columns.find((c) => c.key === '300')
    expect(col.tree).toBeDefined()
  })

  it('has disabled=true for ID and name columns', () => {
    const columns = getAvailableColumnsForTable('asset_hardware', [])
    const idCol = columns.find((c) => c.key === 'name')
    const nameCol = columns.find((c) => c.key === 'displayName')
    expect(idCol.disabled).toBe(true)
    expect(nameCol.disabled).toBe(true)
  })

  it('returns consumable-specific columns', () => {
    const columns = getAvailableColumnsForTable('asset_consumable', [])
    const hasQuantity = columns.some((c) => c.key === 'availableQuantity')
    expect(hasQuantity).toBe(true)
  })

  const consumableQuantityKeys = [
    'totalQuantity',
    'allocatedQuantity',
    'minQuantity',
    'minQuantityType',
  ]

  it('offers the quantity columns on the consumable list, hidden by default', () => {
    const columns = getAvailableColumnsForTable('asset_consumable', [])
    consumableQuantityKeys.forEach((key) => {
      expect(columns.find((c) => c.key === key)).toMatchObject({ default: false })
    })
  })

  it.each(['asset_hardware', 'asset_software', 'asset_non_it', 'cmdb'])(
    'does not offer the consumable quantity columns in %s',
    (moduleName) => {
      const keys = getAvailableColumnsForTable(moduleName, []).map((c) => c.key)
      consumableQuantityKeys.forEach((key) => expect(keys).not.toContain(key))
    }
  )

  it('returns software-specific columns', () => {
    const columns = getAvailableColumnsForTable('asset_software', [])
    const hasVersion = columns.some((c) => c.key === 'version')
    const hasSwType = columns.some((c) => c.key === 'swTypeId')
    expect(hasVersion).toBe(true)
    expect(hasSwType).toBe(true)
  })

  it('returns non-IT specific columns', () => {
    const columns = getAvailableColumnsForTable('asset_non_it', [])
    const hasCondition = columns.some((c) => c.key === 'assetCondition')
    expect(hasCondition).toBe(true)
  })

  it('returns EOSL columns only for software', () => {
    const swCols = getAvailableColumnsForTable('asset_software', [])
    const hwCols = getAvailableColumnsForTable('asset_hardware', [])
    const swHasEosl = swCols.some((c) => c.key === 'EoslPropertyGroup.eoslStatus')
    const hwHasEosl = hwCols.some((c) => c.key === 'EoslPropertyGroup.eoslStatus')
    expect(swHasEosl).toBe(true)
    expect(hwHasEosl).toBe(false)
  })

  it('includes approval status columns for hardware', () => {
    const columns = getAvailableColumnsForTable('asset_hardware', [])
    const hasApproval = columns.some((c) => c.key === 'approvalStatus')
    const hasChecker = columns.some((c) => c.key === 'checkerApprovalStatus')
    expect(hasApproval).toBe(true)
    expect(hasChecker).toBe(true)
  })

  it('returns correct column count for hardware (no custom fields)', () => {
    const columns = getAvailableColumnsForTable('asset_hardware', [])
    expect(columns.length).toBeGreaterThan(20)
  })

  it('custom field columns are appended at end of column list', () => {
    const customFields = [
      { id: 500, title: 'Custom 1', inputType: 'text', type: 'text' },
      { id: 501, title: 'Custom 2', inputType: 'text', type: 'text' },
    ]
    const columns = getAvailableColumnsForTable('asset_hardware', customFields)
    const col1 = columns.find((c) => c.key === '500')
    const col2 = columns.find((c) => c.key === '501')
    expect(col1).toBeDefined()
    expect(col2).toBeDefined()
    // Custom columns should be at the end
    const col1Idx = columns.indexOf(col1)
    const col2Idx = columns.indexOf(col2)
    expect(col2Idx).toBeGreaterThan(col1Idx)
    // They should be the last items
    expect(col2Idx).toBe(columns.length - 1)
    expect(col1Idx).toBe(columns.length - 2)
  })

  it('all default columns have required properties', () => {
    const columns = getAvailableColumnsForTable('asset_hardware', [])
    columns.forEach((col) => {
      expect(col).toHaveProperty('name')
      expect(col).toHaveProperty('key')
      expect(col).toHaveProperty('order')
    })
  })
})

// ===========================================================================
// helpers/option-map.js
// ===========================================================================
describe('option-map.js', () => {
  it('osArchitectureOptions returns correct options', () => {
    const opts = osArchitectureOptions()
    expect(opts).toHaveLength(3)
    expect(opts[0]).toEqual({ text: '64 BIT', key: 'bit_64' })
    expect(opts.some((o) => o.key === 'arm64')).toBe(true)
  })

  it('pcSystemTypeOptions returns options with keys', () => {
    const opts = pcSystemTypeOptions()
    expect(opts.length).toBeGreaterThanOrEqual(9)
    expect(opts[0]).toHaveProperty('text')
    expect(opts[0]).toHaveProperty('key')
  })

  it('deviceStatusOptions returns all statuses', () => {
    const opts = deviceStatusOptions()
    expect(opts.some((o) => o.key === 'ok')).toBe(true)
    expect(opts.some((o) => o.key === 'running')).toBe(true)
    expect(opts.length).toBeGreaterThanOrEqual(14)
  })

  it('driveTypeOptions returns drive types', () => {
    const opts = driveTypeOptions()
    expect(opts.length).toBe(7)
    expect(opts.some((o) => o.key === 'local_disk')).toBe(true)
  })

  it('booleanOptions returns yes/no with translated text', () => {
    const opts = booleanOptions()
    expect(opts).toHaveLength(2)
    expect(opts[0].key).toBe(true)
    expect(opts[1].key).toBe(false)
  })

  it('pointingTypeOptions returns all types', () => {
    const opts = pointingTypeOptions()
    expect(opts.some((o) => o.key === 'mouse')).toBe(true)
    expect(opts.some((o) => o.key === 'touch_screen')).toBe(true)
  })

  it('connectionStatusOptions returns all statuses', () => {
    const opts = connectionStatusOptions()
    expect(opts.length).toBeGreaterThanOrEqual(13)
    expect(opts.some((o) => o.key === 'connected')).toBe(true)
  })

  it('activationStatusOptions returns license statuses', () => {
    const opts = activationStatusOptions()
    expect(opts.some((o) => o.key === 'licensed')).toBe(true)
    expect(opts.some((o) => o.key === 'unlicensed')).toBe(true)
  })

  it('userAccountTypeOptions returns account types', () => {
    const opts = userAccountTypeOptions()
    expect(opts.some((o) => o.key === 'normal_account')).toBe(true)
  })

  it('scopeOptions returns options with singleValueSelection', () => {
    const opts = scopeOptions()
    expect(opts.every((o) => o.singleValueSelection === true)).toBe(true)
    expect(opts.some((o) => o.key === 'global_access')).toBe(true)
  })

  it('memoryTypeOptions returns all memory types', () => {
    const opts = memoryTypeOptions()
    expect(opts.length).toBeGreaterThanOrEqual(26)
    expect(opts.some((o) => o.key === 'ddr4')).toBe(true)
  })

  it('varianceHistoryStatusOptions returns statuses', () => {
    const opts = varianceHistoryStatusOptions()
    expect(opts).toHaveLength(4)
    expect(opts.some((o) => o.key === 'approved')).toBe(true)
  })

  it('assetConditionOptions returns conditions', () => {
    const opts = assetConditionOptions()
    expect(opts).toHaveLength(4)
    expect(opts.some((o) => o.key === 'good')).toBe(true)
  })

  it('softwareUninstallationTaskStatusOptions returns statuses', () => {
    const opts = softwareUninstallationTaskStatusOptions()
    expect(opts).toHaveLength(4)
    expect(opts.some((o) => o.key === 'completed')).toBe(true)
  })

  it('mobileDeviceTypeOptions returns device types', () => {
    const opts = mobileDeviceTypeOptions()
    expect(opts).toHaveLength(2)
  })

  it('usbComponentStatusOptions returns statuses', () => {
    const opts = usbComponentStatusOptions()
    expect(opts.length).toBeGreaterThanOrEqual(15)
    expect(opts.some((o) => o.key === 'mounted')).toBe(true)
  })

  it('allocationStatusOptions returns statuses', () => {
    const opts = allocationStatusOptions()
    expect(opts).toHaveLength(5)
    expect(opts.some((o) => o.key === 'in_use')).toBe(true)
  })

  it('minQualntityTypeOptins returns unit types', () => {
    const opts = minQualntityTypeOptins()
    expect(opts).toHaveLength(2)
  })

  it('locationPreferenceOptions returns options with value prop', () => {
    const opts = locationPreferenceOptions()
    expect(opts).toHaveLength(2)
    expect(opts[0]).toHaveProperty('value', 'default')
  })

  it('enableGeolocationOptions returns boolean options', () => {
    const opts = enableGeolocationOptions()
    expect(opts).toHaveLength(2)
    expect(opts[0].value).toBe(true)
    expect(opts[1].value).toBe(false)
  })

  it('fileServerBuildHistoryStatusOptions returns all statuses', () => {
    const opts = fileServerBuildHistoryStatusOptions()
    expect(opts.length).toBeGreaterThanOrEqual(6)
    expect(opts.some((o) => o.key === 'failed')).toBe(true)
  })
})

describe('getAvailableColumnsForTable — Improvement 6000 user field sorting', () => {
  it.each(['asset_hardware', 'cmdb'])('marks managedById sortable for %s', (moduleName) => {
    const col = getAvailableColumnsForTable(moduleName, []).find((c) => c.key === 'managedById')
    expect(col.sortable).toBe(true)
  })

  it('keeps multi-user assignedUserIds unsortable', () => {
    const col = getAvailableColumnsForTable('asset_hardware', []).find(
      (c) => c.key === 'assignedUserIds'
    )
    expect(col?.sortable ?? false).toBe(false)
  })
})
