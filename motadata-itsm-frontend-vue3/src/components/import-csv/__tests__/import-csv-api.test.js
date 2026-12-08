import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.fn().mockResolvedValue({})
const mockPost = vi.fn().mockResolvedValue({})

vi.mock('@api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
  },
}))

vi.mock('@/utils/id', () => ({
  generateId: () => 'mock-guid',
}))

let portalLoginValue = false
vi.mock('@utils/auth', () => ({
  isPortalLogin: () => portalLoginValue,
}))

vi.mock('moment', () => {
  const m = (val, format) => {
    // Simulate valid month names
    const validMonths = [
      'january',
      'february',
      'march',
      'april',
      'may',
      'june',
      'july',
      'august',
      'september',
      'october',
      'november',
      'december',
    ]
    const lower = typeof val === 'string' ? val.toLowerCase().trim() : ''
    const idx = validMonths.indexOf(lower)
    return {
      isValid: () => idx >= 0,
      month: () => (idx >= 0 ? idx : -1),
    }
  }
  m.year = () => 2025
  return { default: m }
})

import {
  transformCsvContext,
  transformCsvContextForServer,
  getSupportDataApi,
  processStageApi,
  transformHolidayData,
} from '../import-csv-api'

describe('import-csv-api', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    portalLoginValue = false
  })

  describe('transformCsvContext', () => {
    it('transforms context with wizardContext', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          dateFormat: 'dd-MM-yyyy',
          csvFile: 'file.csv',
          header: ['col1'],
          columnMapping: { col1: 'field1' },
          table: { rowList: [{ cellValues: { a: 1 } }] },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.importFileType).toBe('csv')
      expect(result.file).toBe('file.csv')
      expect(result.headers).toEqual(['col1'])
      expect(result.table).toHaveLength(1)
      expect(result.error).toBeNull()
    })

    it('transforms context without wizardContext', () => {
      const context = {
        batchId: 123,
        batchNumber: 'B001',
        messages: ['error1'],
      }
      const result = transformCsvContext(context, 'save_batch')
      expect(result.batchId).toBe(123)
      expect(result.batchNumber).toBe('B001')
      expect(result.error).toEqual(['error1'])
    })

    it('includes success message for save_batch stage', () => {
      const context = {
        batchId: 1,
        messages: [],
        successMessages: ['Imported successfully'],
      }
      const result = transformCsvContext(context, 'save_batch')
      expect(result.success).toBe('Imported successfully')
    })

    it('includes success message for save_batch when wizardContext exists', () => {
      const context = {
        messages: [],
        successMessages: ['Done'],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'save_batch')
      expect(result.success).toBe('Done')
    })

    it('does not include success for non save_batch stage', () => {
      const context = {
        messages: [],
        successMessages: ['Done'],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.success).toBeUndefined()
    })

    it('returns error as messages array when non-empty', () => {
      const context = {
        messages: ['err1', 'err2'],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.error).toEqual(['err1', 'err2'])
    })

    it('returns error null when messages is empty array', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.error).toBeNull()
    })

    it('handles null messages gracefully', () => {
      const context = {
        messages: null,
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.error).toBeNull()
    })

    it('includes assetCiType when present in wizardContext', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
          assetCiTypeId: 42,
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.assetCiType).toBe(42)
    })

    it('does not include assetCiType when absent', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.assetCiType).toBeUndefined()
    })

    it('includes serviceCatalogId when present', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
          serviceCatalogId: 99,
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.serviceCatalogId).toBe(99)
    })

    it('maps all wizardContext fields correctly', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'xls',
          dateFormat: 'yyyy-MM-dd',
          year: 2025,
          discoveryType: 'snmp',
          ipRangeType: 'v4',
          cloudType: 'aws',
          privateCloudType: 'nutanix',
          fieldType: 'oid',
          csvFile: 'data.csv',
          header: ['h1', 'h2'],
          columnMapping: { h1: 'f1' },
          table: { rowList: [] },
          tree: { id: 1 },
          options: { skip: true },
          processedCsvData: [1, 2],
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.importFileType).toBe('xls')
      expect(result.dateFormat).toBe('yyyy-MM-dd')
      expect(result.year).toBe(2025)
      expect(result.discoveryType).toBe('snmp')
      expect(result.ipRangeType).toBe('v4')
      expect(result.cloudType).toBe('aws')
      expect(result.privateCloudType).toBe('nutanix')
      expect(result.snmpFieldType).toBe('oid')
      expect(result.file).toBe('data.csv')
      expect(result.headers).toEqual(['h1', 'h2'])
      expect(result.columnMappings).toEqual({ h1: 'f1' })
      expect(result.selectedRows).toEqual([])
      expect(result.tree).toEqual({ id: 1 })
      expect(result.options).toEqual({ skip: true })
      expect(result.processedCsvData).toEqual([1, 2])
    })

    it('handles table with null rowList gracefully', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: {},
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.table).toEqual([])
    })

    it('handles null table gracefully', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: null,
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.table).toEqual([])
    })

    it('adds guid to each table row', () => {
      const context = {
        messages: [],
        wizardContext: {
          importFileType: 'csv',
          table: {
            rowList: [{ cellValues: { name: 'Alice' } }, { cellValues: { name: 'Bob' } }],
          },
        },
      }
      const result = transformCsvContext(context, 'column_mapping')
      expect(result.table).toHaveLength(2)
      expect(result.table[0].guid).toBe('mock-guid')
      expect(result.table[0].name).toBe('Alice')
      expect(result.table[1].name).toBe('Bob')
    })

    it('returns null success when successMessages is null in save_batch without wizardContext', () => {
      const context = {
        batchId: 1,
        messages: [],
        successMessages: null,
      }
      const result = transformCsvContext(context, 'save_batch')
      expect(result.success).toBeNull()
    })

    it('returns null success when successMessages is null in save_batch with wizardContext', () => {
      const context = {
        messages: [],
        successMessages: null,
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
      }
      const result = transformCsvContext(context, 'save_batch')
      expect(result.success).toBeNull()
    })
  })

  describe('transformCsvContext unique identifiers', () => {
    it('round-trips uniqueIdentifiers from the wizard context', () => {
      const result = transformCsvContext(
        { wizardContext: { uniqueIdentifiers: ['name', 'HardwarePropertyGroup.serialNumber'] } },
        'column_mapping'
      )
      expect(result.uniqueIdentifiers).toEqual(['name', 'HardwarePropertyGroup.serialNumber'])
    })

    it('defaults uniqueIdentifiers to an empty list when the server omits it', () => {
      const result = transformCsvContext({ wizardContext: {} }, 'column_mapping')
      expect(result.uniqueIdentifiers).toEqual([])
    })
  })

  describe('transformCsvContextForServer', () => {
    it('includes uniqueIdentifiers when selected', () => {
      const result = transformCsvContextForServer(
        { moduleName: 'asset_hardware', uniqueIdentifiers: ['name', 'serial'] },
        []
      )
      expect(result.uniqueIdentifiers).toEqual(['name', 'serial'])
    })

    it('omits uniqueIdentifiers when empty or absent', () => {
      expect(
        transformCsvContextForServer({ moduleName: 'asset_hardware', uniqueIdentifiers: [] }, [])
      ).not.toHaveProperty('uniqueIdentifiers')
      expect(transformCsvContextForServer({ moduleName: 'user' }, [])).not.toHaveProperty(
        'uniqueIdentifiers'
      )
    })

    it('transforms data for server with CSV type map', () => {
      const data = {
        moduleName: 'user',
        dateFormat: 'dd-MM-yyyy',
        importFileType: 'csv',
        file: 'test.csv',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.type).toBe('UserCsvWizardContext')
      expect(result.dateFormat).toBe('dd-MM-yyyy')
      expect(result.csvFile).toBe('test.csv')
    })

    it('throws for unknown module name', () => {
      expect(() => transformCsvContextForServer({ moduleName: 'unknown' }, [])).toThrow(
        'type for unknown not found'
      )
    })

    it('includes filtered table when selectedRows provided', () => {
      const data = {
        moduleName: 'user',
        dateFormat: 'dd-MM-yyyy',
        importFileType: 'csv',
        table: [
          { guid: 'a', name: 'Row 1' },
          { guid: 'b', name: 'Row 2' },
        ],
      }
      const result = transformCsvContextForServer(data, ['a'])
      expect(result.table.rowList).toHaveLength(1)
      expect(result.table.rowList[0].cellValues.name).toBe('Row 1')
    })

    it('includes optional fields when present', () => {
      const data = {
        moduleName: 'asset',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        assetCiType: 5,
        discoveryType: 'wmi',
        headers: ['h1'],
        columnMappings: { h1: 'f1' },
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.assetCiTypeId).toBe(5)
      expect(result.discoveryType).toBe('wmi')
      expect(result.header).toEqual(['h1'])
      expect(result.columnMapping).toEqual({ h1: 'f1' })
    })

    it('does not include table when selectedRows is empty', () => {
      const data = {
        moduleName: 'user',
        dateFormat: 'dd-MM-yyyy',
        importFileType: 'csv',
        table: [{ guid: 'a', name: 'Row 1' }],
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.table).toBeUndefined()
    })

    it('does not include table when selectedRows is null', () => {
      const data = {
        moduleName: 'user',
        dateFormat: 'dd-MM-yyyy',
        importFileType: 'csv',
      }
      const result = transformCsvContextForServer(data, null)
      expect(result.table).toBeUndefined()
    })

    it('maps all CSV_TYPE_MAP module names correctly', () => {
      const moduleTypeMap = {
        user: 'UserCsvWizardContext',
        user_group: 'UserGroupCsvWizardContext',
        asset: 'AssetCsvWizardContext',
        asset_group: 'AssetGroupCsvWizardContext',
        ci_group: 'AssetGroupCsvWizardContext',
        request: 'RequestCsvWizardContext',
        service_catalog: 'RequestCsvWizardContext',
        department: 'DepartmentCSVWizardContext',
        location: 'LocationCSVWizardContext',
        contract: 'ContractCsvWizardContext',
        vendor: 'VendorCSVWizardContext',
        product: 'ProductCSVWizardContext',
        manufacturer: 'ManufacturerCSVWizardContext',
        productvendor: 'ProductVendorCsvWizardContext',
        category: 'CategoryCsvWizardContext',
        dependent_value: 'DependentValueCsvWizardContext',
        single_column: 'SingleColumnCsvImportWizardContext',
        ip_network: 'IpNetworkCsvWizardContext',
        cloud_network: 'CloudNetworkCsvWizardContext',
        private_cloud_network: 'PrivateCloudNetworkCsvWizardContext',
        wmi_credential: 'CredentialCsvWizardContext',
        ssh_credential: 'CredentialCsvWizardContext',
        snmp_credential: 'CredentialCsvWizardContext',
        vmware_credential: 'CredentialCsvWizardContext',
        aws_credential: 'CredentialCsvWizardContext',
        azure_credential: 'CredentialCsvWizardContext',
        nutanix_credential: 'CredentialCsvWizardContext',
        cmdb: 'AssetCsvWizardContext',
        asset_hardware: 'AssetCsvWizardContext',
        asset_software: 'AssetCsvWizardContext',
        asset_non_it: 'AssetCsvWizardContext',
        asset_consumable: 'AssetCsvWizardContext',
        software_license: 'SoftwareLicenseWizardContext',
        snmp_property_device: 'SnmpPropertyDeviceWizardContext',
        snmp_property: 'SnmpPropertyWizardContext',
        project: 'ProjectImportWizardContext',
        task: 'TaskCsvWizardContext',
        iprangelocation: 'IpRangeLocationCSVWizardContext',
        day_of_year: 'YearlyHolidayCsvWizardContext',
      }
      for (const [moduleName, expectedType] of Object.entries(moduleTypeMap)) {
        const result = transformCsvContextForServer(
          { moduleName, importFileType: 'csv', dateFormat: 'dd-MM-yyyy' },
          []
        )
        expect(result.type).toBe(expectedType)
      }
    })

    it('emits UserGroupCsvWizardContext type and userType for user_group', () => {
      const data = {
        moduleName: 'user_group',
        userType: 'requester',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.type).toBe('UserGroupCsvWizardContext')
      expect(result.userType).toBe('requester')
    })

    it('emits UserGroupCsvWizardContext type for technician user_group', () => {
      const data = {
        moduleName: 'user_group',
        userType: 'technician',
        importFileType: 'xlsx',
        dateFormat: 'dd-MM-yyyy',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.type).toBe('UserGroupCsvWizardContext')
      expect(result.userType).toBe('technician')
    })

    it('emits AssetGroupCsvWizardContext type without userType for asset_group', () => {
      const data = {
        moduleName: 'asset_group',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.type).toBe('AssetGroupCsvWizardContext')
      expect(result).not.toHaveProperty('userType')
    })

    it('emits AssetGroupCsvWizardContext type without userType for ci_group', () => {
      const data = {
        moduleName: 'ci_group',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.type).toBe('AssetGroupCsvWizardContext')
      expect(result).not.toHaveProperty('userType')
    })

    it('includes ipRangeType when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        ipRangeType: 'range',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.ipRangeType).toBe('range')
    })

    it('includes cloudType when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        cloudType: 'aws',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.cloudType).toBe('aws')
    })

    it('includes privateCloudType when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        privateCloudType: 'nutanix',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.privateCloudType).toBe('nutanix')
    })

    it('includes snmpFieldType as fieldType', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        snmpFieldType: 'oid',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.fieldType).toBe('oid')
    })

    it('includes fieldType directly when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        fieldType: 'custom',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.fieldType).toBe('custom')
    })

    it('includes userType when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        userType: 'technician',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.userType).toBe('technician')
    })

    it('includes refModel when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        refModel: 'department',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.refModel).toBe('department')
    })

    it('includes fieldId when present', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        fieldId: 101,
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.fieldId).toBe(101)
    })

    it('includes serviceCatalogId when present', () => {
      const data = {
        moduleName: 'service_catalog',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        serviceCatalogId: 55,
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.serviceCatalogId).toBe(55)
    })

    it('includes projectId when present', () => {
      const data = {
        moduleName: 'project',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        projectId: 77,
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.projectId).toBe(77)
    })

    it('includes year when present', () => {
      const data = {
        moduleName: 'day_of_year',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        year: 2025,
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.year).toBe(2025)
    })

    it('omits optional fields when absent', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      const result = transformCsvContextForServer(data, [])
      expect(result.csvFile).toBeUndefined()
      expect(result.assetCiTypeId).toBeUndefined()
      expect(result.discoveryType).toBeUndefined()
      expect(result.ipRangeType).toBeUndefined()
      expect(result.cloudType).toBeUndefined()
      expect(result.privateCloudType).toBeUndefined()
      expect(result.fieldType).toBeUndefined()
      expect(result.userType).toBeUndefined()
      expect(result.refModel).toBeUndefined()
      expect(result.fieldId).toBeUndefined()
      expect(result.header).toBeUndefined()
      expect(result.columnMapping).toBeUndefined()
      expect(result.serviceCatalogId).toBeUndefined()
      expect(result.projectId).toBeUndefined()
      expect(result.table).toBeUndefined()
      expect(result.year).toBeUndefined()
    })

    it('filters selected rows from table correctly', () => {
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
        table: [
          { guid: 'a', name: 'Alice' },
          { guid: 'b', name: 'Bob' },
          { guid: 'c', name: 'Charlie' },
        ],
      }
      const result = transformCsvContextForServer(data, ['a', 'c'])
      expect(result.table.rowList).toHaveLength(2)
      expect(result.table.rowList[0].cellValues.name).toBe('Alice')
      expect(result.table.rowList[1].cellValues.name).toBe('Charlie')
    })
  })

  describe('getSupportDataApi', () => {
    it('calls GET /csvwizard/{moduleName}', async () => {
      mockGet.mockResolvedValue({
        propertySet: [{ displayName: 'Name', propKey: 'name', required: true, groupName: 'Basic' }],
      })
      const result = await getSupportDataApi('user')
      expect(mockGet).toHaveBeenCalledWith('/csvwizard/user', expect.any(Object))
      expect(result).toHaveLength(1)
      expect(result[0].columnName).toBe('Name')
      expect(result[0].columnKey).toBe('name')
      expect(result[0].required).toBe(true)
    })

    it('passes additional URL params', async () => {
      mockGet.mockResolvedValue({ propertySet: [] })
      await getSupportDataApi('asset', { ciTypeId: 5 })
      expect(mockGet).toHaveBeenCalledWith(
        '/csvwizard/asset',
        expect.objectContaining({
          params: { ciTypeId: 5 },
          notify: true,
        })
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      portalLoginValue = true
      mockGet.mockResolvedValue({ propertySet: [] })
      await getSupportDataApi('user')
      expect(mockGet).toHaveBeenCalledWith('/cportal/csvwizard/user', expect.any(Object))
    })

    it('maps the unique identifier eligibility flags', async () => {
      mockGet.mockResolvedValue({
        propertySet: [
          {
            displayName: 'Asset Name',
            propKey: 'name',
            uniqueIdentifierSupported: true,
            defaultUniqueIdentifier: true,
          },
          { displayName: 'Acquisition Date', propKey: 'acq' },
        ],
      })
      const result = await getSupportDataApi('asset_hardware', { assetCiType: 5 })
      expect(result[0].uniqueIdentifierSupported).toBe(true)
      expect(result[0].defaultUniqueIdentifier).toBe(true)
      expect(result[1].uniqueIdentifierSupported).toBe(false)
      expect(result[1].defaultUniqueIdentifier).toBe(false)
    })

    it('maps multiple properties correctly', async () => {
      mockGet.mockResolvedValue({
        propertySet: [
          { displayName: 'Name', propKey: 'name', required: true, groupName: 'Basic' },
          { displayName: 'Email', propKey: 'email', required: false, groupName: 'Contact' },
        ],
      })
      const result = await getSupportDataApi('user')
      expect(result).toHaveLength(2)
      expect(result[1].columnName).toBe('Email')
      expect(result[1].required).toBe(false)
      expect(result[1].groupName).toBe('Contact')
    })
  })

  describe('processStageApi', () => {
    it('calls POST /csvwizard/{moduleName}/{stage}', async () => {
      mockPost.mockResolvedValue({
        wizardContext: {
          importFileType: 'csv',
          header: [],
          table: { rowList: [] },
        },
        messages: [],
      })
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      await processStageApi('user', 'column_mapping', data, [])
      expect(mockPost).toHaveBeenCalledWith(
        '/csvwizard/user/column_mapping',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      portalLoginValue = true
      mockPost.mockResolvedValue({
        wizardContext: {
          importFileType: 'csv',
          table: { rowList: [] },
        },
        messages: [],
      })
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      await processStageApi('user', 'upload', data, [])
      expect(mockPost).toHaveBeenCalledWith(
        '/cportal/csvwizard/user/upload',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms response using transformCsvContext', async () => {
      mockPost.mockResolvedValue({
        wizardContext: {
          importFileType: 'csv',
          dateFormat: 'dd-MM-yyyy',
          header: ['col1'],
          table: { rowList: [{ cellValues: { a: 1 } }] },
        },
        messages: [],
      })
      const data = {
        moduleName: 'user',
        importFileType: 'csv',
        dateFormat: 'dd-MM-yyyy',
      }
      const result = await processStageApi('user', 'column_mapping', data, [])
      expect(result.importFileType).toBe('csv')
      expect(result.headers).toEqual(['col1'])
      expect(result.table).toHaveLength(1)
    })
  })

  describe('transformHolidayData', () => {
    it('transforms preview data to holiday format', () => {
      const previewData = [
        { 'Calendar Day': '25', Month: '12', 'Holiday Name': 'Christmas', Status: 'Success' },
        { 'Calendar Day': '1', Month: '1', 'Holiday Name': 'New Year', Status: 'Failed' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result).toHaveLength(1)
      expect(result[0].day).toBe(25)
      expect(result[0].name).toBe('Christmas')
      expect(result[0].year).toBe(2025)
      expect(result[0].isRecurringHoliday).toBe(false)
    })

    it('parses numeric month strings', () => {
      const previewData = [
        { 'Calendar Day': '15', Month: '6', 'Holiday Name': 'Mid Year', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBe(6)
    })

    it('parses month name strings via moment', () => {
      const previewData = [
        {
          'Calendar Day': '4',
          Month: 'July',
          'Holiday Name': 'Independence Day',
          Status: 'Success',
        },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBe(7) // July = index 6 + 1 = 7
    })

    it('returns null month for invalid month string', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: 'InvalidMonth', 'Holiday Name': 'Bad', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBeNull()
    })

    it('returns null month for null month value', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: null, 'Holiday Name': 'No Month', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBeNull()
    })

    it('returns null month for empty string month', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: '', 'Holiday Name': 'Empty Month', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBeNull()
    })

    it('filters out all Failed rows', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: '1', 'Holiday Name': 'A', Status: 'Failed' },
        { 'Calendar Day': '2', Month: '2', 'Holiday Name': 'B', Status: 'Failed' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result).toHaveLength(0)
    })

    it('handles empty previewData', () => {
      const result = transformHolidayData([], 2025)
      expect(result).toEqual([])
    })

    it('assigns guid to each holiday', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: '1', 'Holiday Name': 'NY', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].guid).toBe('mock-guid')
    })

    it('rejects month numbers outside 1-12 range', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: '13', 'Holiday Name': 'Bad', Status: 'Success' },
        { 'Calendar Day': '1', Month: '0', 'Holiday Name': 'Bad2', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBeNull()
      expect(result[1].month).toBeNull()
    })

    it('handles month with whitespace', () => {
      const previewData = [
        { 'Calendar Day': '1', Month: '  3  ', 'Holiday Name': 'Trimmed', Status: 'Success' },
      ]
      const result = transformHolidayData(previewData, 2025)
      expect(result[0].month).toBe(3)
    })
  })
})
