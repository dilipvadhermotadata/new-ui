import { describe, it, expect, vi } from 'vitest'

// Mock @constants
vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

// Mock @utils/get-module-translator
vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))

// Mock all property-fields imports
vi.mock('../helpers/property-fields/hardware-property-field-map', () => ({
  hardwareProperyFieldMap: () => ({ hardware_property_group: [] }),
}))
vi.mock('../helpers/property-fields/nonit-property-field-map', () => ({
  nonitPropertyFieldMap: () => ({ non_it_property_group: [] }),
}))
vi.mock('../helpers/property-fields/computer-property-field-map', () => ({
  ComputerProperyFieldMap: () => ({ computer_property_group: [] }),
}))
vi.mock('../helpers/property-fields/firewall-property-field-map', () => ({
  firewallProperyFieldMap: () => ({ firewall_property_group: [] }),
}))
vi.mock('../helpers/property-fields/snmp-property-field-map', () => ({
  snmpProperyFieldMap: () => ({ snmp_property_group: [] }),
}))
vi.mock('../helpers/property-fields/storage-property-field-map', () => ({
  storageProperyFieldMap: () => ({ storage_property_group: [] }),
}))
vi.mock('../helpers/property-fields/ups-property-field-map', () => ({
  upsProperyFieldMap: () => ({ ups_property_group: [] }),
}))
vi.mock('../helpers/property-fields/mobile-device-property-field-map', () => ({
  mobileDeviceProperyFieldMap: () => ({
    mobile_device_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/rack-property-field-map', () => ({
  rackProperyFieldMap: () => ({ rack_property_group: [] }),
}))
vi.mock('../helpers/property-fields/software-property-field-map', () => ({
  softwareProperyFieldMap: () => ({ software_property_group: [] }),
}))
vi.mock('../helpers/property-fields/cloud-property-group-field-map', () => ({
  cloudPropertyGroupFieldMap: () => ({ cloud_property_group: [] }),
}))
vi.mock('../helpers/property-fields/application-property-field-map', () => ({
  applicationPropertyGroupFieldMap: () => ({
    application_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/vm-instance-property-group-field-map', () => ({
  vmInstancePropertyGroupFieldMap: () => ({
    vm_instance_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/database-property-group-field-map', () => ({
  databasePropertyGroupFieldMap: () => ({ database_property_group: [] }),
}))
vi.mock('../helpers/property-fields/nutanix-host-property-field-map', () => ({
  NutanixHostPropertyFieldMap: () => ({
    nutanix_host_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/nutanix-vm-property-field-map', () => ({
  NutanixVmPropertyFieldMap: () => ({ nutanix_vm_property_group: [] }),
}))
vi.mock('../helpers/property-fields/nutanix-cluster-property-field-map', () => ({
  NutanixClusterPropertyFieldMap: () => ({
    nutanix_cluster_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/nutanix-storage-pool-field-map', () => ({
  NutanixStoragePoolPropertyFieldMap: () => ({
    nutanix_storage_pool_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/nutanix-storage-container-field-map', () => ({
  NutanixStorageContainerPropertyFieldMap: () => ({
    nutanix_storage_container_property_group: [],
  }),
}))
vi.mock('../helpers/property-fields/running-processes-field-map', () => ({
  runningProcessesFieldMap: () => ({ process_component: [] }),
}))

// Mock all component-fields imports
vi.mock('../helpers/component-fields/keyboard-component-field-map', () => ({
  keyboardComponentFieldMap: () => ({ keyboard_component: [] }),
}))
vi.mock('../helpers/component-fields/monitor-component-field-map', () => ({
  monitorComponentFieldMap: () => ({ monitor_component: [] }),
}))
vi.mock('../helpers/component-fields/pointing-device-component-field-map', () => ({
  pointingDeviceComponentFieldMap: () => ({
    pointing_device_component: [],
  }),
}))
vi.mock('../helpers/component-fields/shared-folder-component-field-map', () => ({
  sharedFolderComponentFieldMap: () => ({
    shared_folder_component: [],
  }),
}))
vi.mock('../helpers/component-fields/usb-hub-component-field-map', () => ({
  usbHubComponentFieldMap: () => ({ usb_hub_component: [] }),
}))
vi.mock('../helpers/component-fields/usb-component-field-map', () => ({
  usbComponentFieldMap: () => ({ usb_controller_component: [] }),
}))
vi.mock('../helpers/component-fields/motherboard-component-field-map', () => ({
  motherBoardComponentFieldMap: () => ({ motherboard_component: [] }),
}))
vi.mock('../helpers/component-fields/physical-disk-component-field-map', () => ({
  physicalDiskComponentFieldMap: () => ({
    physical_disk_component: [],
  }),
}))
vi.mock('../helpers/component-fields/ram-component-field-map', () => ({
  ramComponentFieldMap: () => ({ ram_component: [] }),
}))
vi.mock('../helpers/component-fields/snmp-interface-component-field-map', () => ({
  snmpInterfaceComponentFieldMap: () => ({
    snmp_interface_component: [],
  }),
}))
vi.mock('../helpers/component-fields/os-component-field-map', () => ({
  osComponentFieldMap: () => ({ os_component: [] }),
}))
vi.mock('../helpers/component-fields/user-component-field-map', () => ({
  userComponentFieldMap: () => ({ user_component: [] }),
}))
vi.mock('../helpers/component-fields/logical-disk-component-field-map', () => ({
  logicalDiskComponentFieldMap: () => ({
    logical_disk_component: [],
  }),
}))
vi.mock('../helpers/component-fields/network-adapter-component-field-map', () => ({
  networkAdapterComponentFieldMap: () => ({
    network_adapter_component: [],
  }),
}))
vi.mock('../helpers/component-fields/processor-component-field-map', () => ({
  processorComponentFieldMap: () => ({ processor_component: [] }),
}))
vi.mock('../helpers/component-fields/computer-system-component-field-map', () => ({
  computerSystemComponentFieldMap: () => ({
    computer_system_component: [],
  }),
}))
vi.mock('../helpers/component-fields/software-component-field-map', () => ({
  softwareComponentFieldMap: () => ({ software_component: [] }),
}))
vi.mock('../helpers/component-fields/bios-component-field-map', () => ({
  biosComponentFieldMap: () => ({ bios_component: [] }),
}))
vi.mock('../helpers/component-fields/mobile-device-system-component-field-map', () => ({
  mobileDeviceSystemComponentFieldMap: () => ({
    mobile_device_system_component: [],
  }),
}))
vi.mock('../helpers/component-fields/mobile-device-os-component-field-map', () => ({
  mobileDeviceOsComponentFieldMap: () => ({
    mobile_device_os_component: [],
  }),
}))
vi.mock('../helpers/component-fields/mobile-device-network-component-field-map', () => ({
  mobileDeviceNetworkComponentFieldMap: () => ({
    mobile_device_network_component: [],
  }),
}))
vi.mock('../helpers/component-fields/mobile-device-sim-component-field-map', () => ({
  mobileDeviceSimComponentFieldMap: () => ({
    mobile_device_sim_component: [],
  }),
}))
vi.mock('../helpers/component-fields/mobile-device-ram-component-field-map', () => ({
  mobileDeviceRamComponentFieldMap: () => ({
    mobile_device_ram_component: [],
  }),
}))
vi.mock('../helpers/component-fields/mobile-device-external-memory-component-field-map', () => ({
  mobileDeviceExternalMemoryComponentFieldMap: () => ({
    mobile_device_external_memory_component: [],
  }),
}))
vi.mock('../helpers/component-fields/mobile-application-component-field-map', () => ({
  mobileApplicationComponentFieldMap: () => ({
    mobile_application_component: [],
  }),
}))
vi.mock('../helpers/component-fields/cloud-instance-details-component-field-map', () => ({
  cloudInstanceDetailsComponentFieldMap: () => ({
    cloud_instance_details_component: [],
  }),
}))
vi.mock('../helpers/component-fields/cloud-security-details-component-field-map', () => ({
  cloudSecurityDetailsComponentFieldMap: () => ({
    cloud_security_details_component: [],
  }),
}))
vi.mock('../helpers/component-fields/cloud-database-component-field-map', () => ({
  cloudDatabseComponentFieldMap: () => ({
    cloud_database_component: [],
  }),
}))
vi.mock('../helpers/component-fields/storage-bucket-component-field-map', () => ({
  storageBucketComponentFeildMap: () => ({
    storage_bucket_component: [],
  }),
}))

// Mock related-entities-fields imports
vi.mock('../helpers/related-entities-fields/related-host-tab-field-map', () => ({
  hostTabPropertyFieldMap: () => ({ host_tab: [] }),
}))
vi.mock('../helpers/related-entities-fields/related-virtual-machine-tab-field-map', () => ({
  virtualMachineTabPropertyFieldMap: () => ({ virtual_machine: [] }),
}))
vi.mock('../helpers/related-entities-fields/related-storage-container-tab-field-map', () => ({
  storageContainerTabPropertyFieldMap: () => ({
    storage_container: [],
  }),
}))
vi.mock('../helpers/related-entities-fields/related-storage-pool-tab-field-map', () => ({
  storagePoolTabPropertyFieldMap: () => ({ storage_pool: [] }),
}))
vi.mock('../helpers/related-entities-fields/related-cluster-tab-field-map', () => ({
  clusterTabPropertyFieldMap: () => ({ clusters_tab: [] }),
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

    it('returns "asset" by default when no argument provided', () => {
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
  })

  describe('customFieldsForAllAssetType', () => {
    it('returns empty array when fields is null', () => {
      const result = customFieldsForAllAssetType(null, 'asset')
      expect(result).toEqual([])
    })

    it('returns empty array when fields is empty array', () => {
      const result = customFieldsForAllAssetType([], 'asset')
      expect(result).toEqual([])
    })

    it('returns fields with matching model and no assetTypeId', () => {
      const fields = [
        { attributes: { model: 'asset' } },
        { attributes: { model: 'asset', assetTypeId: 'all' } },
        { attributes: { model: 'cmdb' } },
      ]
      const result = customFieldsForAllAssetType(fields, 'asset')
      expect(result).toHaveLength(2)
      expect(result[0]).toEqual({ attributes: { model: 'asset' } })
      expect(result[1]).toEqual({
        attributes: { model: 'asset', assetTypeId: 'all' },
      })
    })

    it('filters fields with ciTypeId for cmdb module', () => {
      const fields = [
        { attributes: { model: 'cmdb' } },
        { attributes: { model: 'cmdb', ciTypeId: 'all' } },
        { attributes: { model: 'cmdb', ciTypeId: '5' } },
      ]
      const result = customFieldsForAllAssetType(fields, 'cmdb')
      expect(result).toHaveLength(2)
    })

    it('excludes fields with specific assetTypeId', () => {
      const fields = [{ attributes: { model: 'asset', assetTypeId: '123' } }]
      const result = customFieldsForAllAssetType(fields, 'asset')
      expect(result).toHaveLength(0)
    })
  })

  describe('customFieldForAssetType', () => {
    const baseFields = [
      {
        attributes: {
          model: 'asset',
          assetTypeId: '1',
          assetPropertyType: 'hardware',
        },
      },
      {
        attributes: {
          model: 'asset',
          assetTypeId: '1',
          assetComponentType: 'os',
        },
      },
      {
        attributes: {
          model: 'asset',
          assetTypeId: '1',
        },
      },
      {
        attributes: {
          model: 'asset',
          assetTypeId: '2',
          assetPropertyType: 'software',
        },
      },
      {
        attributes: {
          model: 'cmdb',
          ciTypeId: '10',
          ciPropertyType: 'network',
        },
      },
    ]

    it('filters by propertyName when provided', () => {
      const result = customFieldForAssetType('asset', baseFields, [1], 'hardware')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.assetPropertyType).toBe('hardware')
    })

    it('filters by componentName when provided', () => {
      const result = customFieldForAssetType('asset', baseFields, [1], undefined, 'os')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.assetComponentType).toBe('os')
    })

    it('returns fields with no propertyType and no componentType when no filter', () => {
      const result = customFieldForAssetType('asset', baseFields, [1])
      expect(result).toHaveLength(1)
      expect(result[0].attributes.assetPropertyType).toBeUndefined()
      expect(result[0].attributes.assetComponentType).toBeUndefined()
    })

    it('handles multiple assetTypeIds', () => {
      const result = customFieldForAssetType('asset', baseFields, [1, 2], 'hardware')
      expect(result).toHaveLength(1)

      const allPropertyResults = customFieldForAssetType('asset', baseFields, [1, 2])
      expect(allPropertyResults).toHaveLength(1)
    })

    it('uses "ci" prefix for cmdb module', () => {
      const result = customFieldForAssetType('cmdb', baseFields, [10], 'network')
      expect(result).toHaveLength(1)
      expect(result[0].attributes.ciPropertyType).toBe('network')
    })

    it('returns empty array when fields is null or undefined', () => {
      const result = customFieldForAssetType('asset', null, [1])
      expect(result).toEqual([])
    })

    it('returns empty array when assetTypeIds is empty', () => {
      const result = customFieldForAssetType('asset', baseFields, [])
      expect(result).toEqual([])
    })
  })
})

// ============================================================
// 2. asset.js - Constants & Maps
// ============================================================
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
} from '../helpers/asset.js'

describe('asset.js', () => {
  describe('constants', () => {
    it('SOFTWARE_COMPONENT has correct value', () => {
      expect(SOFTWARE_COMPONENT).toBe('software_component')
    })

    it('USER_COMPONENT has correct value', () => {
      expect(USER_COMPONENT).toBe('user_component')
    })

    it('COMPUTER_PROPERTY_GROUP has correct value', () => {
      expect(COMPUTER_PROPERTY_GROUP).toBe('computer_property_group')
    })

    it('MOBILE_DEVICE_PROPERTY_GROUP has correct value', () => {
      expect(MOBILE_DEVICE_PROPERTY_GROUP).toBe('mobile_device_property_group')
    })

    it('APPLICATION_PROPERTY_GROUP has correct value', () => {
      expect(APPLICATION_PROPERTY_GROUP).toBe('application_property_group')
    })

    it('MOBILE_APPLICATION_COMPONENT has correct value', () => {
      expect(MOBILE_APPLICATION_COMPONENT).toBe('mobile_application_component')
    })

    it('STORAGE_BUCKET_COMPONENT has correct value', () => {
      expect(STORAGE_BUCKET_COMPONENT).toBe('storage_bucket_component')
    })

    it('CLOUD_DATABASE_COMPONENT has correct value', () => {
      expect(CLOUD_DATABASE_COMPONENT).toBe('cloud_database_component')
    })

    it('PROCESS_COMPONENT has correct value', () => {
      expect(PROCESS_COMPONENT).toBe('process_component')
    })
  })

  describe('assetPropertyMap', () => {
    it('returns an object', () => {
      const result = assetPropertyMap()
      expect(result).toBeTypeOf('object')
    })

    it('contains 21 keys', () => {
      const result = assetPropertyMap()
      expect(Object.keys(result)).toHaveLength(21)
    })

    it('contains all expected property group keys', () => {
      const result = assetPropertyMap()
      const expectedKeys = [
        'computer_property_group',
        'firewall_property_group',
        'hardware_property_group',
        'application_property_group',
        'mobile_device_property_group',
        'rack_property_group',
        'snmp_property_group',
        'software_property_group',
        'storage_property_group',
        'ups_property_group',
        'vmware_property_group',
        'ram_property_group',
        'non_it_property_group',
        'cloud_property_group',
        'vm_instance_property_group',
        'database_property_group',
        'nutanix_host_property_group',
        'nutanix_vm_property_group',
        'nutanix_cluster_property_group',
        'nutanix_storage_pool_property_group',
      ]
      expectedKeys.forEach((key) => {
        expect(result).toHaveProperty(key)
      })
    })

    it('has nutanix_storage_container_property_group key', () => {
      const result = assetPropertyMap()
      expect(result).toHaveProperty('nutanix_storage_container_property_group')
    })
  })

  describe('assetComponentMap', () => {
    it('returns an object', () => {
      const result = assetComponentMap()
      expect(result).toBeTypeOf('object')
    })

    it('contains expected component keys', () => {
      const result = assetComponentMap()
      const expectedKeys = [
        'os_component',
        'bios_component',
        'computer_system_component',
        'ram_component',
        'processor_component',
        'network_adapter_component',
        'motherboard_component',
        'physical_disk_component',
        'logical_disk_component',
        'monitor_component',
        'keyboard_component',
        'pointing_device_component',
        'snmp_interface_component',
        'software_component',
        'user_component',
        'mobile_device_system_component',
        'mobile_device_os_component',
        'mobile_device_network_component',
        'mobile_device_sim_component',
        'mobile_device_ram_component',
        'mobile_device_external_memory_component',
        'mobile_application_component',
        'shared_folder_component',
        'usb_hub_component',
        'usb_controller_component',
        'application_component',
        'cloud_database_component',
        'storage_bucket_component',
      ]
      expectedKeys.forEach((key) => {
        expect(result).toHaveProperty(key)
      })
    })

    it('contains 28 keys plus additional entries', () => {
      const result = assetComponentMap()
      const keys = Object.keys(result)
      expect(keys.length).toBeGreaterThanOrEqual(28)
    })
  })

  describe('listOfRelatedEntitiesMap', () => {
    it('returns an object with 5 keys', () => {
      const result = listOfRelatedEntitiesMap()
      expect(Object.keys(result)).toHaveLength(5)
    })

    it('contains all expected related entity keys', () => {
      const result = listOfRelatedEntitiesMap()
      const expectedKeys = [
        'host_tab',
        'virtual_machine',
        'storage_pool',
        'storage_container',
        'clusters_tab',
      ]
      expectedKeys.forEach((key) => {
        expect(result).toHaveProperty(key)
      })
    })
  })

  describe('assetComponentTypeMap', () => {
    it('returns an object', () => {
      const result = assetComponentTypeMap()
      expect(result).toBeTypeOf('object')
    })

    it('maps bios_component to BiosComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.bios_component).toBe('BiosComponentRest')
    })

    it('maps os_component to OsComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.os_component).toBe('OsComponentRest')
    })

    it('maps software_component to SoftwareComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.software_component).toBe('SoftwareComponentRest')
    })

    it('maps user_component to UserComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.user_component).toBe('UserComponentRest')
    })

    it('maps mobile_device_os_component to MobileDeviceOSComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.mobile_device_os_component).toBe('MobileDeviceOSComponentRest')
    })

    it('maps cloud_database_component to CloudDatabaseComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.cloud_database_component).toBe('CloudDatabaseComponentRest')
    })

    it('maps storage_bucket_component to StorageBucketComponentRest', () => {
      const result = assetComponentTypeMap()
      expect(result.storage_bucket_component).toBe('StorageBucketComponentRest')
    })

    it('maps host_tab to NutanixHostPropertyGroup', () => {
      const result = assetComponentTypeMap()
      expect(result.host_tab).toBe('NutanixHostPropertyGroup')
    })

    it('maps virtual_machine to NutanixVmPropertyGroup', () => {
      const result = assetComponentTypeMap()
      expect(result.virtual_machine).toBe('NutanixVmPropertyGroup')
    })

    it('maps storage_container to NutanixStorageContainerPropertyGroup', () => {
      const result = assetComponentTypeMap()
      expect(result.storage_container).toBe('NutanixStorageContainerPropertyGroup')
    })

    it('maps storage_pool to NutanixStoragePoolPropertyGroup', () => {
      const result = assetComponentTypeMap()
      expect(result.storage_pool).toBe('NutanixStoragePoolPropertyGroup')
    })

    it('maps clusters_tab to NutanixClusterPropertyGroup', () => {
      const result = assetComponentTypeMap()
      expect(result.clusters_tab).toBe('NutanixClusterPropertyGroup')
    })

    it('contains 34 keys', () => {
      const result = assetComponentTypeMap()
      expect(Object.keys(result)).toHaveLength(34)
    })
  })

  describe('propertyComponentFieldMap', () => {
    it('returns an object', () => {
      const result = propertyComponentFieldMap()
      expect(result).toBeTypeOf('object')
    })

    it('is an aggregation of property and component field maps', () => {
      const result = propertyComponentFieldMap()
      const keys = Object.keys(result)
      expect(keys.length).toBeGreaterThan(0)
    })

    it('contains property group keys from mocked property maps', () => {
      const result = propertyComponentFieldMap()
      expect(result).toHaveProperty('hardware_property_group')
      expect(result).toHaveProperty('computer_property_group')
      expect(result).toHaveProperty('firewall_property_group')
    })

    it('contains component keys from mocked component maps', () => {
      const result = propertyComponentFieldMap()
      expect(result).toHaveProperty('os_component')
      expect(result).toHaveProperty('bios_component')
      expect(result).toHaveProperty('software_component')
    })

    it('contains related entity keys from mocked related entity maps', () => {
      const result = propertyComponentFieldMap()
      expect(result).toHaveProperty('host_tab')
      expect(result).toHaveProperty('virtual_machine')
      expect(result).toHaveProperty('clusters_tab')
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

describe('option-map.js', () => {
  describe('osArchitectureOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(osArchitectureOptions())).toBe(true)
    })

    it('returns 3 items', () => {
      expect(osArchitectureOptions()).toHaveLength(3)
    })

    it('each item has text and key properties', () => {
      osArchitectureOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('pcSystemTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(pcSystemTypeOptions())).toBe(true)
    })

    it('returns 9 items', () => {
      expect(pcSystemTypeOptions()).toHaveLength(9)
    })

    it('each item has text and key properties', () => {
      pcSystemTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('deviceStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(deviceStatusOptions())).toBe(true)
    })

    it('returns 14 items', () => {
      expect(deviceStatusOptions()).toHaveLength(14)
    })

    it('each item has text and key properties', () => {
      deviceStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('driveTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(driveTypeOptions())).toBe(true)
    })

    it('returns 7 items', () => {
      expect(driveTypeOptions()).toHaveLength(7)
    })

    it('each item has text and key properties', () => {
      driveTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('booleanOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(booleanOptions())).toBe(true)
    })

    it('returns 2 items', () => {
      expect(booleanOptions()).toHaveLength(2)
    })

    it('each item has text and key properties', () => {
      booleanOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('pointingTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(pointingTypeOptions())).toBe(true)
    })

    it('returns 9 items', () => {
      expect(pointingTypeOptions()).toHaveLength(9)
    })

    it('each item has text and key properties', () => {
      pointingTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('connectionStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(connectionStatusOptions())).toBe(true)
    })

    it('returns 13 items', () => {
      expect(connectionStatusOptions()).toHaveLength(13)
    })

    it('each item has text and key properties', () => {
      connectionStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('activationStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(activationStatusOptions())).toBe(true)
    })

    it('returns 7 items', () => {
      expect(activationStatusOptions()).toHaveLength(7)
    })

    it('each item has text and key properties', () => {
      activationStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('userAccountTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(userAccountTypeOptions())).toBe(true)
    })

    it('returns 5 items', () => {
      expect(userAccountTypeOptions()).toHaveLength(5)
    })

    it('each item has text and key properties', () => {
      userAccountTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('scopeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(scopeOptions())).toBe(true)
    })

    it('returns 5 items', () => {
      expect(scopeOptions()).toHaveLength(5)
    })

    it('each item has text and key properties', () => {
      scopeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('memoryTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(memoryTypeOptions())).toBe(true)
    })

    it('returns 27 items', () => {
      expect(memoryTypeOptions()).toHaveLength(27)
    })

    it('each item has text and key properties', () => {
      memoryTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('varianceHistoryStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(varianceHistoryStatusOptions())).toBe(true)
    })

    it('returns 4 items', () => {
      expect(varianceHistoryStatusOptions()).toHaveLength(4)
    })

    it('each item has text and key properties', () => {
      varianceHistoryStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('assetConditionOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(assetConditionOptions())).toBe(true)
    })

    it('returns 4 items', () => {
      expect(assetConditionOptions()).toHaveLength(4)
    })

    it('each item has text and key properties', () => {
      assetConditionOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('softwareUninstallationTaskStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(softwareUninstallationTaskStatusOptions())).toBe(true)
    })

    it('returns 4 items', () => {
      expect(softwareUninstallationTaskStatusOptions()).toHaveLength(4)
    })

    it('each item has text and key properties', () => {
      softwareUninstallationTaskStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('mobileDeviceTypeOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(mobileDeviceTypeOptions())).toBe(true)
    })

    it('returns 2 items', () => {
      expect(mobileDeviceTypeOptions()).toHaveLength(2)
    })

    it('each item has text and key properties', () => {
      mobileDeviceTypeOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('usbComponentStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(usbComponentStatusOptions())).toBe(true)
    })

    it('returns 15 items', () => {
      expect(usbComponentStatusOptions()).toHaveLength(15)
    })

    it('each item has text and key properties', () => {
      usbComponentStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('allocationStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(allocationStatusOptions())).toBe(true)
    })

    it('returns 5 items', () => {
      expect(allocationStatusOptions()).toHaveLength(5)
    })

    it('each item has text and key properties', () => {
      allocationStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('minQualntityTypeOptins', () => {
    it('returns an array', () => {
      expect(Array.isArray(minQualntityTypeOptins())).toBe(true)
    })

    it('returns 2 items', () => {
      expect(minQualntityTypeOptins()).toHaveLength(2)
    })

    it('each item has text and key properties', () => {
      minQualntityTypeOptins().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })

  describe('locationPreferenceOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(locationPreferenceOptions())).toBe(true)
    })

    it('returns 2 items', () => {
      expect(locationPreferenceOptions()).toHaveLength(2)
    })

    it('each item has text and value properties', () => {
      locationPreferenceOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('value')
      })
    })
  })

  describe('enableGeolocationOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(enableGeolocationOptions())).toBe(true)
    })

    it('returns 2 items', () => {
      expect(enableGeolocationOptions()).toHaveLength(2)
    })

    it('each item has text and value properties', () => {
      enableGeolocationOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('value')
      })
    })
  })

  describe('fileServerBuildHistoryStatusOptions', () => {
    it('returns an array', () => {
      expect(Array.isArray(fileServerBuildHistoryStatusOptions())).toBe(true)
    })

    it('returns 6 items', () => {
      expect(fileServerBuildHistoryStatusOptions()).toHaveLength(6)
    })

    it('each item has text and key properties', () => {
      fileServerBuildHistoryStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('key')
      })
    })
  })
})
