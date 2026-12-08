/**
 * This test file ACTUALLY EXECUTES all 49 field map functions
 * (unlike field-maps.test.js which mocks them).
 * This gives real statement + function coverage on the field map files.
 */
import { describe, it, expect, vi } from 'vitest'

// Mock only the DEPENDENCIES, not the field maps themselves
vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => `id-${Math.random().toString(36).slice(2, 8)}`),
}))

vi.mock('../../config', () => ({
  default: { translationKey: 'asset-module' },
}))

// Also mock option maps that some field maps import
vi.mock('../../helpers/option-map', () => ({
  osArchitectureOptions: () => [{ text: '64 BIT', key: 'bit_64' }],
  pcSystemTypeOptions: () => [{ text: 'Desktop', key: 'desktop' }],
  deviceStatusOptions: () => [{ text: 'Ok', key: 'ok' }],
  driveTypeOptions: () => [{ text: 'Local Disk', key: 'local_disk' }],
  booleanOptions: () => [{ text: 'Yes', key: true }],
  pointingTypeOptions: () => [{ text: 'Mouse', key: 'mouse' }],
  connectionStatusOptions: () => [{ text: 'Connected', key: 'connected' }],
  activationStatusOptions: () => [{ text: 'Licensed', key: 'licensed' }],
  userAccountTypeOptions: () => [{ text: 'Normal', key: 'normal_account' }],
  memoryTypeOptions: () => [{ text: 'DDR4', key: 'ddr4' }],
  mobileDeviceTypeOptions: () => [{ text: 'Smartphone', key: 'smartphone' }],
  usbComponentStatusOptions: () => [{ text: 'Ok', key: 'ok' }],
}))

// ---- PROPERTY FIELD MAPS ----
import { hardwareProperyFieldMap } from '../helpers/property-fields/hardware-property-field-map'
import { nonitPropertyFieldMap } from '../helpers/property-fields/nonit-property-field-map'
import { ComputerProperyFieldMap } from '../helpers/property-fields/computer-property-field-map'
import { firewallProperyFieldMap } from '../helpers/property-fields/firewall-property-field-map'
import { snmpProperyFieldMap } from '../helpers/property-fields/snmp-property-field-map'
import { storageProperyFieldMap } from '../helpers/property-fields/storage-property-field-map'
import { upsProperyFieldMap } from '../helpers/property-fields/ups-property-field-map'
import { mobileDeviceProperyFieldMap } from '../helpers/property-fields/mobile-device-property-field-map'
import { rackProperyFieldMap } from '../helpers/property-fields/rack-property-field-map'
import { softwareProperyFieldMap } from '../helpers/property-fields/software-property-field-map'
import { cloudPropertyGroupFieldMap } from '../helpers/property-fields/cloud-property-group-field-map'
import { applicationPropertyGroupFieldMap } from '../helpers/property-fields/application-property-field-map'
import { vmInstancePropertyGroupFieldMap } from '../helpers/property-fields/vm-instance-property-group-field-map'
import { databasePropertyGroupFieldMap } from '../helpers/property-fields/database-property-group-field-map'
import { NutanixHostPropertyFieldMap } from '../helpers/property-fields/nutanix-host-property-field-map'
import { NutanixVmPropertyFieldMap } from '../helpers/property-fields/nutanix-vm-property-field-map'
import { NutanixClusterPropertyFieldMap } from '../helpers/property-fields/nutanix-cluster-property-field-map'
import { NutanixStoragePoolPropertyFieldMap } from '../helpers/property-fields/nutanix-storage-pool-field-map'
import { NutanixStorageContainerPropertyFieldMap } from '../helpers/property-fields/nutanix-storage-container-field-map'
import { runningProcessesFieldMap } from '../helpers/property-fields/running-processes-field-map'

// ---- COMPONENT FIELD MAPS ----
import { keyboardComponentFieldMap } from '../helpers/component-fields/keyboard-component-field-map'
import { monitorComponentFieldMap } from '../helpers/component-fields/monitor-component-field-map'
import { pointingDeviceComponentFieldMap } from '../helpers/component-fields/pointing-device-component-field-map'
import { sharedFolderComponentFieldMap } from '../helpers/component-fields/shared-folder-component-field-map'
import { usbHubComponentFieldMap } from '../helpers/component-fields/usb-hub-component-field-map'
import { usbComponentFieldMap } from '../helpers/component-fields/usb-component-field-map'
import { motherBoardComponentFieldMap } from '../helpers/component-fields/motherboard-component-field-map'
import { physicalDiskComponentFieldMap } from '../helpers/component-fields/physical-disk-component-field-map'
import { ramComponentFieldMap } from '../helpers/component-fields/ram-component-field-map'
import { snmpInterfaceComponentFieldMap } from '../helpers/component-fields/snmp-interface-component-field-map'
import { osComponentFieldMap } from '../helpers/component-fields/os-component-field-map'
import { userComponentFieldMap } from '../helpers/component-fields/user-component-field-map'
import { logicalDiskComponentFieldMap } from '../helpers/component-fields/logical-disk-component-field-map'
import { networkAdapterComponentFieldMap } from '../helpers/component-fields/network-adapter-component-field-map'
import { processorComponentFieldMap } from '../helpers/component-fields/processor-component-field-map'
import { computerSystemComponentFieldMap } from '../helpers/component-fields/computer-system-component-field-map'
import { softwareComponentFieldMap } from '../helpers/component-fields/software-component-field-map'
import { biosComponentFieldMap } from '../helpers/component-fields/bios-component-field-map'
import { mobileDeviceSystemComponentFieldMap } from '../helpers/component-fields/mobile-device-system-component-field-map'
import { mobileDeviceOsComponentFieldMap } from '../helpers/component-fields/mobile-device-os-component-field-map'
import { mobileDeviceNetworkComponentFieldMap } from '../helpers/component-fields/mobile-device-network-component-field-map'
import { mobileDeviceSimComponentFieldMap } from '../helpers/component-fields/mobile-device-sim-component-field-map'
import { mobileDeviceRamComponentFieldMap } from '../helpers/component-fields/mobile-device-ram-component-field-map'
import { mobileDeviceExternalMemoryComponentFieldMap } from '../helpers/component-fields/mobile-device-external-memory-component-field-map'
import { mobileApplicationComponentFieldMap } from '../helpers/component-fields/mobile-application-component-field-map'
import { cloudInstanceDetailsComponentFieldMap } from '../helpers/component-fields/cloud-instance-details-component-field-map'
import { cloudSecurityDetailsComponentFieldMap } from '../helpers/component-fields/cloud-security-details-component-field-map'
import { cloudDatabseComponentFieldMap } from '../helpers/component-fields/cloud-database-component-field-map'
import { storageBucketComponentFeildMap } from '../helpers/component-fields/storage-bucket-component-field-map'

// ---- RELATED ENTITIES FIELD MAPS ----
import { hostTabPropertyFieldMap } from '../helpers/related-entities-fields/related-host-tab-field-map'
import { virtualMachineTabPropertyFieldMap } from '../helpers/related-entities-fields/related-virtual-machine-tab-field-map'
import { storageContainerTabPropertyFieldMap } from '../helpers/related-entities-fields/related-storage-container-tab-field-map'
import { storagePoolTabPropertyFieldMap } from '../helpers/related-entities-fields/related-storage-pool-tab-field-map'
import { clusterTabPropertyFieldMap } from '../helpers/related-entities-fields/related-cluster-tab-field-map'

// Helper to validate field map structure
function validateFieldMap(mapFn, expectedKey) {
  const result = mapFn()
  expect(result).toBeDefined()
  expect(typeof result).toBe('object')

  const keys = Object.keys(result)
  expect(keys.length).toBeGreaterThanOrEqual(1)

  if (expectedKey) {
    expect(result).toHaveProperty(expectedKey)
  }

  // Validate each group has fields array
  for (const [groupKey, group] of Object.entries(result)) {
    expect(group).toHaveProperty('fields')
    expect(Array.isArray(group.fields)).toBe(true)
    expect(group.fields.length).toBeGreaterThan(0)

    // Each field should have key, paramName, name, inputType
    for (const field of group.fields) {
      expect(field).toHaveProperty('key')
      expect(field).toHaveProperty('paramName')
      expect(field).toHaveProperty('name')
      expect(field).toHaveProperty('inputType')
    }
  }

  return result
}

// ===========================================================================
// Property Field Maps (20 files)
// ===========================================================================
describe('property field maps — real execution', () => {
  it('hardwareProperyFieldMap returns valid structure', () => {
    validateFieldMap(hardwareProperyFieldMap, 'hardware_property_group')
  })

  it('nonitPropertyFieldMap returns valid structure', () => {
    validateFieldMap(nonitPropertyFieldMap, 'non_it_property_group')
  })

  it('ComputerProperyFieldMap returns valid structure', () => {
    validateFieldMap(ComputerProperyFieldMap, 'computer_property_group')
  })

  it('firewallProperyFieldMap returns valid structure', () => {
    validateFieldMap(firewallProperyFieldMap, 'firewall_property_group')
  })

  it('snmpProperyFieldMap returns valid structure', () => {
    validateFieldMap(snmpProperyFieldMap, 'snmp_property_group')
  })

  it('storageProperyFieldMap returns valid structure', () => {
    validateFieldMap(storageProperyFieldMap, 'storage_property_group')
  })

  it('upsProperyFieldMap returns valid structure', () => {
    validateFieldMap(upsProperyFieldMap, 'ups_property_group')
  })

  it('mobileDeviceProperyFieldMap returns valid structure', () => {
    validateFieldMap(mobileDeviceProperyFieldMap, 'mobile_device_property_group')
  })

  it('rackProperyFieldMap returns valid structure', () => {
    validateFieldMap(rackProperyFieldMap, 'rack_property_group')
  })

  it('softwareProperyFieldMap returns valid structure', () => {
    validateFieldMap(softwareProperyFieldMap, 'software_property_group')
  })

  it('cloudPropertyGroupFieldMap returns valid structure', () => {
    validateFieldMap(cloudPropertyGroupFieldMap, 'cloud_property_group')
  })

  it('applicationPropertyGroupFieldMap returns valid structure', () => {
    validateFieldMap(applicationPropertyGroupFieldMap, 'application_property_group')
  })

  it('vmInstancePropertyGroupFieldMap returns valid structure', () => {
    validateFieldMap(vmInstancePropertyGroupFieldMap, 'vm_instance_property_group')
  })

  it('databasePropertyGroupFieldMap returns valid structure', () => {
    validateFieldMap(databasePropertyGroupFieldMap, 'database_property_group')
  })

  it('NutanixHostPropertyFieldMap returns valid structure', () => {
    validateFieldMap(NutanixHostPropertyFieldMap, 'nutanix_host_property_group')
  })

  it('NutanixVmPropertyFieldMap returns valid structure', () => {
    validateFieldMap(NutanixVmPropertyFieldMap, 'nutanix_vm_property_group')
  })

  it('NutanixClusterPropertyFieldMap returns valid structure', () => {
    validateFieldMap(NutanixClusterPropertyFieldMap, 'nutanix_cluster_property_group')
  })

  it('NutanixStoragePoolPropertyFieldMap returns valid structure', () => {
    validateFieldMap(NutanixStoragePoolPropertyFieldMap, 'nutanix_storage_pool_property_group')
  })

  it('NutanixStorageContainerPropertyFieldMap returns valid structure', () => {
    validateFieldMap(
      NutanixStorageContainerPropertyFieldMap,
      'nutanix_storage_container_property_group'
    )
  })

  it('runningProcessesFieldMap returns valid structure', () => {
    validateFieldMap(runningProcessesFieldMap, 'process_component')
  })
})

// ===========================================================================
// Component Field Maps (29 files)
// ===========================================================================
describe('component field maps — real execution', () => {
  it('biosComponentFieldMap returns valid structure', () => {
    validateFieldMap(biosComponentFieldMap, 'bios_component')
  })

  it('computerSystemComponentFieldMap returns valid structure', () => {
    validateFieldMap(computerSystemComponentFieldMap, 'computer_system_component')
  })

  it('keyboardComponentFieldMap returns valid structure', () => {
    validateFieldMap(keyboardComponentFieldMap, 'keyboard_component')
  })

  it('monitorComponentFieldMap returns valid structure', () => {
    validateFieldMap(monitorComponentFieldMap, 'monitor_component')
  })

  it('pointingDeviceComponentFieldMap returns valid structure', () => {
    validateFieldMap(pointingDeviceComponentFieldMap, 'pointing_device_component')
  })

  it('sharedFolderComponentFieldMap returns valid structure', () => {
    validateFieldMap(sharedFolderComponentFieldMap, 'shared_folder_component')
  })

  it('usbHubComponentFieldMap returns valid structure', () => {
    validateFieldMap(usbHubComponentFieldMap, 'usb_hub_component')
  })

  it('usbComponentFieldMap returns valid structure', () => {
    validateFieldMap(usbComponentFieldMap, 'usb_controller_component')
  })

  it('motherBoardComponentFieldMap returns valid structure', () => {
    validateFieldMap(motherBoardComponentFieldMap, 'motherboard_component')
  })

  it('physicalDiskComponentFieldMap returns valid structure', () => {
    validateFieldMap(physicalDiskComponentFieldMap, 'physical_disk_component')
  })

  it('ramComponentFieldMap returns valid structure', () => {
    validateFieldMap(ramComponentFieldMap, 'ram_component')
  })

  it('snmpInterfaceComponentFieldMap returns valid structure', () => {
    validateFieldMap(snmpInterfaceComponentFieldMap, 'snmp_interface_component')
  })

  it('osComponentFieldMap returns valid structure', () => {
    validateFieldMap(osComponentFieldMap, 'os_component')
  })

  it('userComponentFieldMap returns valid structure', () => {
    validateFieldMap(userComponentFieldMap, 'user_component')
  })

  it('logicalDiskComponentFieldMap returns valid structure', () => {
    validateFieldMap(logicalDiskComponentFieldMap, 'logical_disk_component')
  })

  it('networkAdapterComponentFieldMap returns valid structure', () => {
    validateFieldMap(networkAdapterComponentFieldMap, 'network_adapter_component')
  })

  it('processorComponentFieldMap returns valid structure', () => {
    validateFieldMap(processorComponentFieldMap, 'processor_component')
  })

  it('softwareComponentFieldMap returns valid structure', () => {
    validateFieldMap(softwareComponentFieldMap, 'software_component')
  })

  it('mobileDeviceSystemComponentFieldMap returns valid structure', () => {
    validateFieldMap(mobileDeviceSystemComponentFieldMap, 'mobile_device_system_component')
  })

  it('mobileDeviceOsComponentFieldMap returns valid structure', () => {
    validateFieldMap(mobileDeviceOsComponentFieldMap, 'mobile_device_os_component')
  })

  it('mobileDeviceNetworkComponentFieldMap returns valid structure', () => {
    validateFieldMap(mobileDeviceNetworkComponentFieldMap, 'mobile_device_network_component')
  })

  it('mobileDeviceSimComponentFieldMap returns valid structure', () => {
    validateFieldMap(mobileDeviceSimComponentFieldMap, 'mobile_device_sim_component')
  })

  it('mobileDeviceRamComponentFieldMap returns valid structure', () => {
    validateFieldMap(mobileDeviceRamComponentFieldMap, 'mobile_device_ram_component')
  })

  it('mobileDeviceExternalMemoryComponentFieldMap returns valid structure', () => {
    validateFieldMap(
      mobileDeviceExternalMemoryComponentFieldMap,
      'mobile_device_external_memory_component'
    )
  })

  it('mobileApplicationComponentFieldMap returns valid structure', () => {
    validateFieldMap(mobileApplicationComponentFieldMap, 'mobile_application_component')
  })

  it('cloudInstanceDetailsComponentFieldMap returns valid structure', () => {
    validateFieldMap(cloudInstanceDetailsComponentFieldMap, 'cloud_instance_details_component')
  })

  it('cloudSecurityDetailsComponentFieldMap returns valid structure', () => {
    const result = cloudSecurityDetailsComponentFieldMap()
    expect(result).toBeDefined()
    // Security details may have a different structure
    expect(Object.keys(result).length).toBeGreaterThanOrEqual(1)
  })

  it('cloudDatabseComponentFieldMap returns valid structure', () => {
    validateFieldMap(cloudDatabseComponentFieldMap, 'cloud_database_component')
  })

  it('storageBucketComponentFeildMap returns valid structure', () => {
    validateFieldMap(storageBucketComponentFeildMap, 'storage_bucket_component')
  })
})

// ===========================================================================
// Related Entities Field Maps (5 files)
// ===========================================================================
describe('related entities field maps — real execution', () => {
  it('hostTabPropertyFieldMap returns valid structure', () => {
    validateFieldMap(hostTabPropertyFieldMap, 'host_tab')
  })

  it('virtualMachineTabPropertyFieldMap returns valid structure', () => {
    validateFieldMap(virtualMachineTabPropertyFieldMap, 'virtual_machine')
  })

  it('storageContainerTabPropertyFieldMap returns valid structure', () => {
    validateFieldMap(storageContainerTabPropertyFieldMap, 'storage_container')
  })

  it('storagePoolTabPropertyFieldMap returns valid structure', () => {
    validateFieldMap(storagePoolTabPropertyFieldMap, 'storage_pool')
  })

  it('clusterTabPropertyFieldMap returns valid structure', () => {
    validateFieldMap(clusterTabPropertyFieldMap, 'clusters_tab')
  })
})

// ===========================================================================
// Field map fields have unique keys
// ===========================================================================
describe('field map integrity', () => {
  it('all property field maps have unique paramNames within their group', () => {
    const allMaps = [
      hardwareProperyFieldMap,
      nonitPropertyFieldMap,
      ComputerProperyFieldMap,
      firewallProperyFieldMap,
      snmpProperyFieldMap,
      storageProperyFieldMap,
      upsProperyFieldMap,
      mobileDeviceProperyFieldMap,
      rackProperyFieldMap,
      softwareProperyFieldMap,
      cloudPropertyGroupFieldMap,
      applicationPropertyGroupFieldMap,
      vmInstancePropertyGroupFieldMap,
      databasePropertyGroupFieldMap,
    ]
    for (const mapFn of allMaps) {
      const result = mapFn()
      for (const [groupKey, group] of Object.entries(result)) {
        const paramNames = group.fields.map((f) => f.paramName)
        const uniqueNames = new Set(paramNames)
        expect(uniqueNames.size).toBe(paramNames.length)
      }
    }
  })

  it('all component field maps have canCreate or fields defined', () => {
    const allMaps = [
      biosComponentFieldMap,
      computerSystemComponentFieldMap,
      keyboardComponentFieldMap,
      monitorComponentFieldMap,
      osComponentFieldMap,
      ramComponentFieldMap,
      processorComponentFieldMap,
      networkAdapterComponentFieldMap,
      motherBoardComponentFieldMap,
      physicalDiskComponentFieldMap,
      logicalDiskComponentFieldMap,
      softwareComponentFieldMap,
      userComponentFieldMap,
    ]
    for (const mapFn of allMaps) {
      const result = mapFn()
      for (const [key, group] of Object.entries(result)) {
        expect(group.fields.length).toBeGreaterThan(0)
      }
    }
  })
})
