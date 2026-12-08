import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@modules/asset/helpers/asset', () => ({
  assetComponentTypeMap: vi.fn(() => ({
    hardware: 'HardwareComponentRest',
    software: 'SoftwareComponentRest',
  })),
}))
vi.mock('../user', () => ({
  transformUserForVuex: vi.fn((u) => ({ id: u.id, name: u.name })),
}))
vi.mock('@data/audit', () => ({
  transformAudit: vi.fn((a) => ({ id: a.id, text: a.auditString })),
}))
vi.mock('../baseline', () => ({
  transformRules: vi.fn((r) => ({ ...r, ruleTransformed: true })),
  transformRulesForServer: vi.fn((r) => ({ ...r, ruleForServer: true })),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformAssetForList,
  transformVmForDetail,
  transformSoftwareUninstallTask,
  transformSoftwareUninstallTasForServer,
  transformAssetForDetail,
  transformAssetForServer,
  transformAssetComponentForServer,
  transformAssetComponent,
  transformAssetProperties,
  transformSuggestedRelationshipForServer,
  transformSummaryBaseline,
  transformSummaryBaselineForServer,
  transformSummaryVariance,
  transformBaselineHistory,
  transformBaselineCompareInfo,
  transformVarianceHistory,
  transformRdpHistory,
  transformUsedByOrLocationHistory,
  transformGeolocationHistory,
  transformGeolocationCoordinates,
  transformAssetSystemAction,
  transformAssetUtilizationHistory,
  transformAssetPropertyGroupRest,
  transformProperties,
  transformDiscoveryComponentRestProperties,
} from '@data/asset'
import { transformUserForVuex } from '../user'
import { transformAudit } from '@data/audit'
import { generateId } from '@utils/id'

describe('asset.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformAssetForList', () => {
    const buildAsset = (overrides = {}) => ({
      id: 1,
      name: 'Server-01',
      displayName: 'Server 01',
      type: 'HardwareAssetRest',
      model: 'HardwareAsset',
      assetTypeId: 10,
      removed: false,
      deleteableOob: true,
      updatebleOob: true,
      createdTime: 111,
      updatedTime: 222,
      updatedById: 50,
      updatedByName: 'Admin',
      mandatory: true,
      defaultLatitude: 40.7,
      defaultLongitude: -74.0,
      createdById: 51,
      models: 'nutanix-m',
      assetPropertyMap: {
        hardware_property_group: { serialNumber: 'HW-SN-001' },
      },
      ...overrides,
    })

    it('maps removed to archived', () => {
      expect(transformAssetForList(buildAsset({ removed: true })).archived).toBe(true)
    })

    it('maps createdTime to createdAt', () => {
      expect(transformAssetForList(buildAsset()).createdAt).toBe(111)
    })

    it('maps updatedTime to updatedAt', () => {
      expect(transformAssetForList(buildAsset()).updatedAt).toBe(222)
    })

    it('maps deleteableOob to canDelete', () => {
      expect(transformAssetForList(buildAsset({ deleteableOob: false })).canDelete).toBe(false)
    })

    it('maps updatebleOob to canEdit', () => {
      expect(transformAssetForList(buildAsset({ updatebleOob: false })).canEdit).toBe(false)
    })

    it('maps mandatory to isMandatory', () => {
      expect(transformAssetForList(buildAsset()).isMandatory).toBe(true)
    })

    it('maps createdById to createdBy', () => {
      expect(transformAssetForList(buildAsset()).createdBy).toBe(51)
    })

    it('maps models to nutanixModel', () => {
      expect(transformAssetForList(buildAsset()).nutanixModel).toBe('nutanix-m')
    })

    it('generates guid via generateId', () => {
      expect(transformAssetForList(buildAsset()).guid).toBe('mock-guid')
      expect(generateId).toHaveBeenCalled()
    })

    it('keeps the consumable quantity fields so list columns can render them', () => {
      const result = transformAssetForList(
        buildAsset({
          totalQuantity: 2,
          allocatedQuantity: 1,
          availableQuantity: 1,
          minQuantity: 5,
          minQuantityType: 'unit',
        })
      )

      expect(result.totalQuantity).toBe(2)
      expect(result.allocatedQuantity).toBe(1)
      expect(result.availableQuantity).toBe(1)
      expect(result.minQuantity).toBe(5)
      expect(result.minQuantityType).toBe('unit')
    })

    it('spreads fieldValueDetails into result', () => {
      const fvd = { 1001: 'val1', 1002: 'val2' }
      const result = transformAssetForList(buildAsset({ fieldValueDetails: fvd }))
      expect(result[1001]).toBe('val1')
      expect(result.fieldValueDetails).toEqual(fvd)
    })

    it('defaults fieldValueDetails to empty object', () => {
      const asset = buildAsset()
      delete asset.fieldValueDetails
      expect(transformAssetForList(asset).fieldValueDetails).toEqual({})
    })

    it('creates lastUpdatedByData via transformUserForVuex', () => {
      transformAssetForList(buildAsset())
      expect(transformUserForVuex).toHaveBeenCalledWith({ id: 50, name: 'Admin' })
    })

    it('overrides id when relationId is present', () => {
      const result = transformAssetForList(buildAsset({ relationId: 99 }))
      expect(result.id).toBe('1:HardwareAsset')
      expect(result.relationId).toBe(99)
    })

    it('preserves original id when relationId is absent', () => {
      expect(transformAssetForList(buildAsset()).id).toBe(1)
    })

    it('reads serialNumber from assetPropertyMap for HardwareAssetRest', () => {
      expect(transformAssetForList(buildAsset()).serialNumber).toBe('HW-SN-001')
    })

    it('reads serialNumber from assetPropertyMap for NonITAssetRest', () => {
      const result = transformAssetForList(
        buildAsset({
          type: 'NonITAssetRest',
          assetPropertyMap: { non_it_property_group: { serialNumber: 'NIT-SN' } },
        })
      )
      expect(result.serialNumber).toBe('NIT-SN')
    })

    it('flattens warranty dates and manufacturer from hardware_property_group to top level', () => {
      const result = transformAssetForList(
        buildAsset({
          assetPropertyMap: {
            hardware_property_group: {
              serialNumber: 'HW-SN-001',
              warrantyStartDate: 1000,
              warrentyExpirationDate: 2000,
              manufacturerId: 7,
            },
          },
        })
      )
      expect(result.warrantyStartDate).toBe(1000)
      expect(result.warrentyExpirationDate).toBe(2000)
      expect(result.manufacturerId).toBe(7)
    })

    it('flattens warranty dates for NonITAssetRest and leaves manufacturer undefined', () => {
      const result = transformAssetForList(
        buildAsset({
          type: 'NonITAssetRest',
          assetPropertyMap: {
            non_it_property_group: {
              serialNumber: 'NIT-SN',
              warrantyStartDate: 1000,
              warrentyExpirationDate: 2000,
            },
          },
        })
      )
      expect(result.warrantyStartDate).toBe(1000)
      expect(result.warrentyExpirationDate).toBe(2000)
      expect(result.manufacturerId).toBeUndefined()
    })

    it('defaults defaultLatitude/defaultLongitude to empty string when falsy', () => {
      const result = transformAssetForList(
        buildAsset({ defaultLatitude: null, defaultLongitude: undefined })
      )
      expect(result.defaultLatitude).toBe('')
      expect(result.defaultLongitude).toBe('')
    })

    it('preserves defaultLatitude/defaultLongitude when truthy', () => {
      const result = transformAssetForList(buildAsset())
      expect(result.defaultLatitude).toBe(40.7)
      expect(result.defaultLongitude).toBe(-74.0)
    })
  })

  describe('transformVmForDetail', () => {
    it('maps all VM detail fields', () => {
      const result = transformVmForDetail({
        id: 1,
        assetDispalyName: 'VM-01',
        assetName: 'vm01',
        cpuLimit: 4,
        cpuReservation: 2,
        cpuShares: 1000,
        cpuSharesLevel: 'normal',
        hardwareAssetId: 10,
        memoryLimit: 8192,
        memoryReservation: 4096,
        memoryShares: 2000,
        memorySharesLevel: 'high',
        ci: true,
      })
      expect(result.id).toBe(1)
      expect(result.cpuLimit).toBe(4)
      expect(result.ci).toBe(true)
    })
  })

  describe('transformSoftwareUninstallTask', () => {
    it('maps all fields', () => {
      const result = transformSoftwareUninstallTask({
        id: 1,
        name: 'Uninstall Chrome',
        assetId: 2,
        status: 'pending',
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Uninstall Chrome')
      expect(result.assetId).toBe(2)
    })

    it('maps uninstall command type fields', () => {
      const result = transformSoftwareUninstallTask({
        id: 1,
        uninstallCommandType: 'custom_uninstall_command',
        silentUninstallCommand: 'C:\\remove.exe /silent',
        uninstallScript: '',
        scriptType: null,
      })
      expect(result.uninstallCommandType).toBe('custom_uninstall_command')
      expect(result.silentUninstallCommand).toBe('C:\\remove.exe /silent')
    })

    it('maps script fields', () => {
      const result = transformSoftwareUninstallTask({
        id: 1,
        uninstallCommandType: 'script_uninstall_command',
        uninstallScript: 'Uninstall-Package Foo',
        scriptType: 'ps1',
      })
      expect(result.uninstallCommandType).toBe('script_uninstall_command')
      expect(result.uninstallScript).toBe('Uninstall-Package Foo')
      expect(result.scriptType).toBe('ps1')
    })

    it('defaults uninstallCommandType to pre_uninstall_command when absent', () => {
      const result = transformSoftwareUninstallTask({ id: 1 })
      expect(result.uninstallCommandType).toBe('pre_uninstall_command')
      expect(result.silentUninstallCommand).toBe('')
      expect(result.uninstallScript).toBe('')
      expect(result.scriptType).toBeNull()
    })
  })

  describe('transformSoftwareUninstallTasForServer', () => {
    it('maps asetTypeId (typo) to assetTypeId', () => {
      const result = transformSoftwareUninstallTasForServer({
        asetTypeId: 7,
        name: 'test',
      })
      expect(result.assetTypeId).toBe(7)
    })

    it('does not include id in output', () => {
      const result = transformSoftwareUninstallTasForServer({ id: 99, name: 'test' })
      expect(result).not.toHaveProperty('id')
    })

    it('maps asset identity and scheduling fields in server payload', () => {
      const result = transformSoftwareUninstallTasForServer({
        name: 'Remove Foo',
        assetId: 11,
        assetName: 'WS-01',
        assetType: 'Workstation',
        asetTypeId: 7,
        assetDisplayName: 'Workstation 01',
        uninstallationDate: 1700000000000,
        unistalltationTimeBy: 'scheduled',
      })
      expect(result.name).toBe('Remove Foo')
      expect(result.assetId).toBe(11)
      expect(result.assetName).toBe('WS-01')
      expect(result.assetType).toBe('Workstation')
      expect(result.assetTypeId).toBe(7)
      expect(result.assetDisplayName).toBe('Workstation 01')
      expect(result.uninstallationDate).toBe(1700000000000)
      expect(result.unistalltationTimeBy).toBe('scheduled')
    })

    it('maps assignment, status and result fields in server payload', () => {
      const result = transformSoftwareUninstallTasForServer({
        assignedUserIds: [1, 2],
        createdTime: 1699999999999,
        status: 'pending',
        result: 'success',
      })
      expect(result.assignedUserIds).toEqual([1, 2])
      expect(result.createdTime).toBe(1699999999999)
      expect(result.status).toBe('pending')
      expect(result.result).toBe('success')
    })
  })

  describe('transformAssetForDetail', () => {
    it('extends list with extra detail fields', () => {
      const result = transformAssetForDetail({
        id: 1,
        name: 'Asset',
        type: 'HardwareAssetRest',
        model: 'HardwareAsset',
        enableMinQuantityNotification: true,
        minQuantity: 5,
        minQuantityType: 'absolute',
        removed: false,
        deleteableOob: true,
        updatebleOob: true,
        updatedById: 1,
        updatedByName: 'Admin',
        assetPropertyMap: { hardware_property_group: { serialNumber: 'SN-1' } },
      })
      expect(result.enableMinQuantityNotification).toBe(true)
      expect(result.minQuantity).toBe(5)
      expect(result.archived).toBe(false)
    })
  })

  describe('transformAssetForServer', () => {
    it('collects numeric keys into fieldValueDetails', () => {
      const result = transformAssetForServer({ 1001: 'val1', 1002: 'val2', name: 'Server' })
      expect(result.fieldValueDetails).toEqual({ 1001: 'val1', 1002: 'val2' })
      expect(result.name).toBe('Server')
    })

    it('merges existing fieldValueDetails with numeric keys', () => {
      const result = transformAssetForServer({
        fieldValueDetails: { 999: 'existing' },
        1001: 'new',
      })
      expect(result.fieldValueDetails['999']).toBe('existing')
      expect(result.fieldValueDetails['1001']).toBe('new')
    })

    it('merges fieldValueDetailsForAssetType', () => {
      const result = transformAssetForServer({
        fieldValueDetailsForAssetType: { 500: 'type-val' },
      })
      expect(result.fieldValueDetails['500']).toBe('type-val')
    })

    it('defaults description to empty string when falsy', () => {
      expect(transformAssetForServer({ description: null }).description).toBe('')
    })

    it('preserves description when truthy', () => {
      expect(transformAssetForServer({ description: 'Desc' }).description).toBe('Desc')
    })

    it('builds assetPropertyMap for HardwareAssetRest with serialNumber', () => {
      const result = transformAssetForServer({
        type: 'HardwareAssetRest',
        serialNumber: 'HW-SN',
      })
      expect(result.assetPropertyMap).toEqual({
        hardware_property_group: {
          serialNumber: 'HW-SN',
          type: 'HardwarePropertyGroupRest',
        },
      })
    })

    it('builds assetPropertyMap for NonITAssetRest with serialNumber', () => {
      const result = transformAssetForServer({
        type: 'NonITAssetRest',
        serialNumber: 'NIT-SN',
      })
      expect(result.assetPropertyMap).toEqual({
        non_it_property_group: {
          serialNumber: 'NIT-SN',
          type: 'NonITPropertyGroupRest',
        },
      })
    })

    it('does not build assetPropertyMap for other types', () => {
      const result = transformAssetForServer({
        type: 'SoftwareAssetRest',
        serialNumber: 'SW-SN',
      })
      expect(result.assetPropertyMap).toBeUndefined()
    })

    it('nests warranty dates and manufacturer in hardware_property_group', () => {
      const result = transformAssetForServer({
        type: 'HardwareAssetRest',
        serialNumber: 'HW-SN',
        warrantyStartDate: 1000,
        warrentyExpirationDate: 2000,
        manufacturerId: 7,
      })
      expect(result.assetPropertyMap).toEqual({
        hardware_property_group: {
          serialNumber: 'HW-SN',
          warrantyStartDate: 1000,
          warrentyExpirationDate: 2000,
          manufacturerId: 7,
          type: 'HardwarePropertyGroupRest',
        },
      })
    })

    it('nests warranty dates for NonITAssetRest but never manufacturer', () => {
      const result = transformAssetForServer({
        type: 'NonITAssetRest',
        serialNumber: 'NIT-SN',
        warrantyStartDate: 1000,
        warrentyExpirationDate: 2000,
        manufacturerId: 7,
      })
      expect(result.assetPropertyMap).toEqual({
        non_it_property_group: {
          serialNumber: 'NIT-SN',
          warrantyStartDate: 1000,
          warrentyExpirationDate: 2000,
          type: 'NonITPropertyGroupRest',
        },
      })
      expect(result.assetPropertyMap.non_it_property_group).not.toHaveProperty('manufacturerId')
    })

    it('nests auditDate in hardware_property_group (bulk update)', () => {
      const result = transformAssetForServer({
        type: 'HardwareAssetRest',
        auditDate: 5000,
      })
      expect(result.assetPropertyMap).toEqual({
        hardware_property_group: {
          auditDate: 5000,
          type: 'HardwarePropertyGroupRest',
        },
      })
    })

    it('nests auditDate in non_it_property_group (bulk update)', () => {
      const result = transformAssetForServer({
        type: 'NonITAssetRest',
        auditDate: 5000,
      })
      expect(result.assetPropertyMap).toEqual({
        non_it_property_group: {
          auditDate: 5000,
          type: 'NonITPropertyGroupRest',
        },
      })
    })

    it('omits empty/undefined warranty and manufacturer values from the property group', () => {
      const result = transformAssetForServer({
        type: 'HardwareAssetRest',
        serialNumber: 'HW-SN',
        warrantyStartDate: undefined,
        warrentyExpirationDate: '',
        manufacturerId: null,
      })
      expect(result.assetPropertyMap.hardware_property_group).toEqual({
        serialNumber: 'HW-SN',
        type: 'HardwarePropertyGroupRest',
      })
    })

    it('builds the property group from warranty fields even without serialNumber', () => {
      const result = transformAssetForServer({
        type: 'HardwareAssetRest',
        warrantyStartDate: 1000,
      })
      expect(result.assetPropertyMap).toEqual({
        hardware_property_group: {
          warrantyStartDate: 1000,
          type: 'HardwarePropertyGroupRest',
        },
      })
    })

    it('excludes guid, approvalStatus, checkerApprovalStatus', () => {
      const result = transformAssetForServer({
        guid: 'x',
        approvalStatus: 'approved',
        checkerApprovalStatus: 'pending',
        name: 'Asset',
      })
      expect(result).not.toHaveProperty('guid')
      expect(result).not.toHaveProperty('approvalStatus')
      expect(result).not.toHaveProperty('checkerApprovalStatus')
    })
  })

  describe('transformAssetComponentForServer', () => {
    it('maps type through assetComponentTypeMap', () => {
      const result = transformAssetComponentForServer({ id: 1, type: 'hardware' })
      expect(result.type).toBe('HardwareComponentRest')
    })

    it('does not replace type when absent', () => {
      const result = transformAssetComponentForServer({ id: 3, name: 'comp' })
      expect(result).not.toHaveProperty('type')
    })

    it('does not replace type when falsy', () => {
      const result = transformAssetComponentForServer({ type: '' })
      expect(result.type).toBe('')
    })
  })

  describe('transformAssetComponent', () => {
    it('reverse maps type via Invert', () => {
      expect(transformAssetComponent({ type: 'HardwareComponentRest' }).type).toBe('hardware')
    })

    it('spreads fieldValueDetails', () => {
      const result = transformAssetComponent({
        type: 'HardwareComponentRest',
        fieldValueDetails: { 100: 'fv1' },
      })
      expect(result[100]).toBe('fv1')
    })
  })

  describe('transformAssetProperties', () => {
    it('spreads fieldValueDetails into property', () => {
      const result = transformAssetProperties({
        id: 1,
        fieldValueDetails: { 100: 'a' },
      })
      expect(result[100]).toBe('a')
      expect(result.id).toBe(1)
    })
  })

  describe('transformSuggestedRelationshipForServer', () => {
    it('maps only specific fields', () => {
      const result = transformSuggestedRelationshipForServer({
        refId: 1,
        destinationTypeId: 2,
        relationTypeId: 3,
        inverse: true,
        extra: 'no',
      })
      expect(result).toEqual({ refId: 1, destinationTypeId: 2, relationTypeId: 3, inverse: true })
    })
  })

  describe('transformSummaryBaseline', () => {
    it('maps fields and transforms rules', () => {
      const result = transformSummaryBaseline({
        id: 1,
        name: 'BL',
        displayName: 'Baseline 1',
        description: 'desc',
        createdTime: 1000,
        createdById: 10,
        publishedDate: 2000,
        baselineId: 20,
        rules: [{ id: 'r1' }],
      })
      expect(result.rules).toEqual([{ id: 'r1', ruleTransformed: true }])
      expect(result.publishedDate).toBe(2000)
    })
  })

  describe('transformSummaryBaselineForServer', () => {
    it('transforms rules for server', () => {
      const result = transformSummaryBaselineForServer({
        id: 1,
        name: 'BL',
        description: 'desc',
        createdTime: 1000,
        createdById: 10,
        rules: [{ id: 'r1' }],
      })
      expect(result.rules).toEqual([{ id: 'r1', ruleForServer: true }])
    })
  })

  describe('transformSummaryVariance', () => {
    it('maps all fields', () => {
      const result = transformSummaryVariance({
        id: 1,
        status: 'detected',
        fieldName: 'size',
        fromValue: '100',
        toValue: '200',
      })
      expect(result.id).toBe(1)
      expect(result.status).toBe('detected')
    })
  })

  describe('transformBaselineHistory', () => {
    it('maps fields and transforms rules', () => {
      const result = transformBaselineHistory({
        id: 1,
        latest: true,
        baselineName: 'BL-01',
        rules: [{ id: 'r1' }],
      })
      expect(result.rules).toEqual([{ id: 'r1', ruleTransformed: true }])
      expect(result.latest).toBe(true)
    })
  })

  describe('transformBaselineCompareInfo', () => {
    it('maps baseline values and generates id', () => {
      const result = transformBaselineCompareInfo({
        fieldKey: 'fk1',
        fieldName: 'Field',
        baseline1Value: 'v1',
        baseline2Value: 'v2',
        different: true,
      })
      expect(result.baselineOneValue).toBe('v1')
      expect(result.baselineTwoValue).toBe('v2')
      expect(result.id).toBe('mock-guid')
    })
  })

  describe('transformRdpHistory', () => {
    it('generates id and maps fields', () => {
      const result = transformRdpHistory({
        startTime: 1000,
        endTime: 2000,
        duration: 1000,
        userId: 10,
        reason: 'maint',
        rdpUserIds: [20],
      })
      expect(result.id).toBe('mock-guid')
      expect(result.startTime).toBe(1000)
      expect(result.userId).toBe(10)
    })
  })

  describe('transformUsedByOrLocationHistory', () => {
    it('maps all fields', () => {
      const result = transformUsedByOrLocationHistory({
        id: 1,
        startTime: 1000,
        value: 'user-1',
        approvalStatus: 'approved',
      })
      expect(result.id).toBe(1)
      expect(result.approvalStatus).toBe('approved')
    })
  })

  describe('transformGeolocationHistory', () => {
    it('extends transformAudit with geolocation fields', () => {
      const result = transformGeolocationHistory({
        id: 1,
        auditString: 'Location changed',
        historyLogTime: 5000,
        loggingPreference: 'auto',
        locationName: 'NYC',
        longitude: -74.0,
        latitude: 40.7,
      })
      expect(transformAudit).toHaveBeenCalled()
      expect(result.createdAt).toBe(5000)
      expect(result.locationName).toBe('NYC')
    })
  })

  describe('transformGeolocationCoordinates', () => {
    it('maps all fields', () => {
      const result = transformGeolocationCoordinates({
        id: 1,
        name: 'GPS-01',
        latitude: 40.7,
        longitude: -74.0,
        assetId: 20,
      })
      expect(result.id).toBe(1)
      expect(result.latitude).toBe(40.7)
    })

    it('maps historyId used to persist the resolved address', () => {
      const result = transformGeolocationCoordinates({ id: 1, historyId: 77 })
      expect(result.historyId).toBe(77)
    })

    it('leaves historyId undefined when absent', () => {
      const result = transformGeolocationCoordinates({ id: 1 })
      expect(result.historyId).toBeUndefined()
    })
  })

  describe('transformAssetSystemAction', () => {
    it('maps systemAction to actionType and commandState to currentStatus', () => {
      const result = transformAssetSystemAction({
        id: 1,
        systemAction: 'reboot',
        commandState: 'completed',
        result: 'success',
        createdById: 10,
        createdTime: 1000,
        updatedTime: 2000,
      })
      expect(result.actionType).toBe('reboot')
      expect(result.currentStatus).toBe('completed')
      expect(result.createdBy).toBe(10)
      expect(result.createdAt).toBe(1000)
      expect(result.updatedAt).toBe(2000)
    })
  })

  describe('transformAssetUtilizationHistory', () => {
    it('maps all fields with renamed keys', () => {
      const result = transformAssetUtilizationHistory({
        id: 1,
        assetStartTime: 1000,
        createdById: 30,
        createdTime: 3000,
        updatedTime: 4000,
      })
      expect(result.createdBy).toBe(30)
      expect(result.createdAt).toBe(3000)
      expect(result.updatedTime).toBe(4000)
    })
  })

  describe('transformAssetPropertyGroupRest', () => {
    it('returns fields when matching type found', () => {
      const result = transformAssetPropertyGroupRest(
        [
          {
            type: 'HardwarePropertyGroupRest',
            serialNumber: 'SN-1',
            auditDate: 1000,
            warrentyExpirationDate: 2000,
          },
        ],
        'HardwarePropertyGroupRest'
      )
      expect(result).toEqual({
        serialNumber: 'SN-1',
        auditDate: 1000,
        warrentyExpirationDate: 2000,
      })
    })

    it('returns empty object when no match', () => {
      expect(
        transformAssetPropertyGroupRest([{ type: 'Other' }], 'HardwarePropertyGroupRest')
      ).toEqual({})
    })

    it('returns empty object for empty list', () => {
      expect(transformAssetPropertyGroupRest([], 'HardwarePropertyGroupRest')).toEqual({})
    })
  })

  describe('transformProperties', () => {
    it('returns ComputerPropertyGroup', () => {
      const result = transformProperties([
        { type: 'ComputerPropertyGroupRest', osArchitecture: 'x64', osVersion: '10' },
      ])
      expect(result.ComputerPropertyGroup.osArchitecture).toBe('x64')
    })

    it('returns RamPropertyGroup', () => {
      const result = transformProperties([{ type: 'RamPropertyGroupRest', totalSize: 16384 }])
      expect(result.RamPropertyGroup).toEqual({ totalSize: 16384 })
    })

    it('returns HardwarePropertyGroup', () => {
      const result = transformProperties([
        { type: 'HardwarePropertyGroupRest', serialNumber: 'SN-1', auditDate: 1000 },
      ])
      expect(result.HardwarePropertyGroup.serialNumber).toBe('SN-1')
    })

    it('returns EoslPropertyGroup', () => {
      const result = transformProperties([
        { type: 'EoslPropertyGroupRest', releaseDate: 1000, eoslStatus: 'active' },
      ])
      expect(result.EoslPropertyGroup.releaseDate).toBe(1000)
    })

    it('handles null list', () => {
      expect(transformProperties(null)).toEqual({})
    })

    it('handles empty list', () => {
      expect(transformProperties([])).toEqual({})
    })
  })

  describe('transformDiscoveryComponentRestProperties', () => {
    it('returns MotherboardComponent', () => {
      const result = transformDiscoveryComponentRestProperties([
        {
          type: 'MotherboardComponentRest',
          manufacturerId: 1,
          serialNumber: 'MB-SN',
          version: '1.0',
        },
      ])
      expect(result.MotherboardComponent).toEqual({
        manufacturerId: 1,
        serialNumber: 'MB-SN',
        version: '1.0',
      })
    })

    it('returns ComputerSystemComponent', () => {
      const result = transformDiscoveryComponentRestProperties([
        {
          type: 'ComputerSystemComponentRest',
          manufacturerId: 2,
          modelName: 'ThinkPad',
          systemFamily: 'Lenovo',
        },
      ])
      expect(result.ComputerSystemComponent.modelName).toBe('ThinkPad')
    })

    it('handles null list', () => {
      expect(transformDiscoveryComponentRestProperties(null)).toEqual({})
    })

    it('handles empty list', () => {
      expect(transformDiscoveryComponentRestProperties([])).toEqual({})
    })
  })

  describe('transformAssetForList - additional branches', () => {
    const buildAsset = (overrides = {}) => ({
      id: 1,
      name: 'Server-01',
      type: 'HardwareAssetRest',
      model: 'HardwareAsset',
      removed: false,
      deleteableOob: true,
      updatebleOob: true,
      updatedById: 50,
      updatedByName: 'Admin',
      ...overrides,
    })

    it('returns undefined serialNumber for non-hardware/non-IT asset types', () => {
      const result = transformAssetForList(
        buildAsset({
          type: 'SoftwareAssetRest',
          assetPropertyMap: { hardware_property_group: { serialNumber: 'SW-SN' } },
        })
      )
      expect(result.serialNumber).toBeUndefined()
    })

    it('returns undefined serialNumber when assetPropertyMap is absent', () => {
      const asset = buildAsset()
      delete asset.assetPropertyMap
      const result = transformAssetForList(asset)
      expect(result.serialNumber).toBeUndefined()
    })

    it('returns NutanixVmPropertyGroup for nutanix VM properties', () => {
      const result = transformProperties([
        {
          type: 'NutanixVmPropertyGroupRest',
          memorySize: 4096,
          UUID: 'uuid-1',
          powerState: 'on',
          hyperVType: 'kvm',
          hostUUID: 'host-uuid',
        },
      ])
      expect(result.NutanixVmPropertyGroup.UUID).toBe('uuid-1')
      expect(result.NutanixVmPropertyGroup.powerState).toBe('on')
    })

    it('returns NutanixHostPropertyGroup for nutanix host properties', () => {
      const result = transformProperties([
        {
          type: 'NutanixHostPropertyGroupRest',
          state: 'normal',
          numberOfVms: 5,
          hostType: 'kvm',
          cvmIP: '10.0.0.1',
          cpuSpeed: 3.0,
          memorySize: 8192,
        },
      ])
      expect(result.NutanixHostPropertyGroup.state).toBe('normal')
      expect(result.NutanixHostPropertyGroup.numberOfVms).toBe(5)
    })

    it('returns NutanixStorageContainerPropertyGroup', () => {
      const result = transformProperties([
        {
          type: 'NutanixStorageContainerPropertyGroupRest',
          containerId: 'c1',
          uuid: 'u1',
          size: 1024,
        },
      ])
      expect(result.NutanixStorageContainerPropertyGroup.containerId).toBe('c1')
    })

    it('returns NutanixStoragePoolPropertyGroup', () => {
      const result = transformProperties([
        { type: 'NutanixStoragePoolPropertyGroupRest', poolId: 'p1', uuid: 'u2', size: 2048 },
      ])
      expect(result.NutanixStoragePoolPropertyGroup.poolId).toBe('p1')
    })

    it('returns NutanixClusterPropertyGroup', () => {
      const result = transformProperties([
        {
          type: 'NutanixClusterPropertyGroupRest',
          clusterName: 'Cluster-1',
          UUID: 'cl-uuid',
          version: '5.0',
          internalSubnet: '10.0.0.0/24',
          externalSubnet: '192.168.0.0/24',
          architecture: 'x86',
          state: 'healthy',
        },
      ])
      expect(result.NutanixClusterPropertyGroup.clusterName).toBe('Cluster-1')
    })

    it('returns NonITPropertyGroup for NonIT type', () => {
      const result = transformProperties([
        {
          type: 'NonITPropertyGroupRest',
          serialNumber: 'NIT-SN',
          auditDate: 1000,
          warrentyExpirationDate: 2000,
        },
      ])
      expect(result.NonITPropertyGroup.serialNumber).toBe('NIT-SN')
    })
  })

  describe('transformAssetForServer - additional branches', () => {
    it('creates fieldValueDetails when no existing fieldValueDetails and numeric key found', () => {
      const result = transformAssetForServer({ 500: 'newval', name: 'Asset' })
      expect(result.fieldValueDetails['500']).toBe('newval')
    })

    it('does not add assetPropertyMap when serialNumber key is absent', () => {
      const result = transformAssetForServer({ name: 'Asset', type: 'HardwareAssetRest' })
      expect(result).not.toHaveProperty('assetPropertyMap')
    })

    it('does not add description when description key is absent', () => {
      const result = transformAssetForServer({ name: 'Asset' })
      expect(result.description).toBeUndefined()
    })

    it('builds assetPropertyMap for HardwareAssetRest without serialNumber (no serialNumber key in map)', () => {
      const result = transformAssetForServer({
        type: 'HardwareAssetRest',
        serialNumber: null,
      })
      expect(result.assetPropertyMap).toEqual({
        hardware_property_group: {
          type: 'HardwarePropertyGroupRest',
        },
      })
    })

    it('excludes fieldValueDetails and fieldValueDetailsForAssetType from top-level object', () => {
      const result = transformAssetForServer({
        fieldValueDetails: { 100: 'a' },
        fieldValueDetailsForAssetType: { 200: 'b' },
        name: 'Test',
      })
      expect(result.name).toBe('Test')
      expect(result.fieldValueDetails).toBeDefined()
    })
  })

  describe('transformAssetComponent - additional branches', () => {
    it('does not replace type when type is absent', () => {
      const result = transformAssetComponent({ id: 5, name: 'comp' })
      expect(result).not.toHaveProperty('type')
    })

    it('spreads empty fieldValueDetails', () => {
      const result = transformAssetComponent({ id: 5 })
      expect(result.id).toBe(5)
    })
  })
})
