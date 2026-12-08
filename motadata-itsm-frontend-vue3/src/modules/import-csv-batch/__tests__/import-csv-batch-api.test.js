import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockPost = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockIsPortalLogin = vi.hoisted(() => vi.fn().mockReturnValue(false))
const mockBuildRelational = vi.hoisted(() =>
  vi.fn((...args) => ({
    type: 'RelationalQualificationRest',
    field: args[0],
    operator: args[1],
    value: args[2],
    valueType: args[3],
    paramType: args[4],
  }))
)
const mockBuildFlat = vi.hoisted(() =>
  vi.fn((quals) => ({
    type: 'FlatQualificationRest',
    quals: [...(quals || [])],
  }))
)

vi.mock('@api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
  },
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: (...args) => mockIsPortalLogin(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: (...args) => mockBuildRelational(...args),
  buildFlatQualificationStructure: (...args) => mockBuildFlat(...args),
}))

import {
  transformCsvBatchForList,
  transformCsvBatch,
  getCsvBatchApi,
  getCsvBatchesApi,
} from '../import-csv-batch-api'

describe('import-csv-batch-api', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    mockIsPortalLogin.mockClear()
    mockBuildRelational.mockClear()
    mockBuildFlat.mockClear()
    mockIsPortalLogin.mockReturnValue(false)
  })

  // --- transformCsvBatchForList ---
  describe('transformCsvBatchForList', () => {
    const sampleData = {
      name: 'BATCH-001',
      id: 42,
      status: 'success',
      createdTime: 1700000000000,
      totalCount: 100,
      successRecordCount: 95,
      failedRecordCount: 5,
      endTime: 1700003600000,
      startTime: 1700000000000,
      createdById: 7,
      discoveryType: 'wmi',
      ipRangeType: 'range',
      cloudType: 'aws',
      privateCloudType: 'vmware',
      message: 'Completed',
      importFileType: 'csv',
      model: 'user',
    }

    it('maps all fields correctly', () => {
      const result = transformCsvBatchForList(sampleData)
      expect(result).toEqual({
        batchNumber: 'BATCH-001',
        id: 42,
        status: 'success',
        createdTime: 1700000000000,
        totalCount: 100,
        successRecordCount: 95,
        failedRecordCount: 5,
        endTime: 1700003600000,
        createdBy: 7,
        discoveryType: 'wmi',
        ipRangeType: 'range',
        cloudType: 'aws',
        privateCloudType: 'vmware',
        message: 'Completed',
        processingTime: 3600000,
        importFileType: 'csv',
        moduleName: 'user',
      })
    })

    it('calculates processingTime as endTime - startTime when endTime > 0', () => {
      const result = transformCsvBatchForList({
        ...sampleData,
        startTime: 1000,
        endTime: 5000,
      })
      expect(result.processingTime).toBe(4000)
    })

    it('sets processingTime to 0 when endTime is 0', () => {
      const result = transformCsvBatchForList({
        ...sampleData,
        startTime: 1000,
        endTime: 0,
      })
      expect(result.processingTime).toBe(0)
    })

    it('sets processingTime to 0 when endTime is negative', () => {
      const result = transformCsvBatchForList({
        ...sampleData,
        startTime: 1000,
        endTime: -1,
      })
      expect(result.processingTime).toBe(0)
    })

    it('maps name to batchNumber', () => {
      const result = transformCsvBatchForList({ ...sampleData, name: 'B-999' })
      expect(result.batchNumber).toBe('B-999')
    })

    it('maps createdById to createdBy', () => {
      const result = transformCsvBatchForList({ ...sampleData, createdById: 123 })
      expect(result.createdBy).toBe(123)
    })

    it('maps model to moduleName', () => {
      const result = transformCsvBatchForList({ ...sampleData, model: 'asset' })
      expect(result.moduleName).toBe('asset')
    })
  })

  // --- transformCsvBatch ---
  describe('transformCsvBatch', () => {
    const sampleData = {
      name: 'BATCH-002',
      id: 55,
      status: 'in_progress',
      createdById: 10,
      createdTime: 1700000000000,
      startTime: 1700000000000,
      endTime: 1700001000000,
      totalCount: 50,
      successRecordCount: 30,
      failedRecordCount: 20,
      message: 'Processing',
      importFileType: 'xlsx',
      model: 'category',
    }

    it('maps all fields correctly', () => {
      const result = transformCsvBatch(sampleData)
      expect(result).toEqual({
        batchNumber: 'BATCH-002',
        batchId: 55,
        status: 'in_progress',
        createdBy: 10,
        createdTime: 1700000000000,
        startTime: 1700000000000,
        endTime: 1700001000000,
        totalCount: 50,
        successRecordCount: 30,
        failedRecordCount: 20,
        message: 'Processing',
        importFileType: 'xlsx',
        moduleName: 'category',
      })
    })

    it('maps id to batchId (not id)', () => {
      const result = transformCsvBatch(sampleData)
      expect(result.batchId).toBe(55)
      expect(result.id).toBeUndefined()
    })

    it('includes startTime (unlike list transform)', () => {
      const result = transformCsvBatch(sampleData)
      expect(result.startTime).toBe(1700000000000)
    })

    it('does not include processingTime (unlike list transform)', () => {
      const result = transformCsvBatch(sampleData)
      expect(result.processingTime).toBeUndefined()
    })
  })

  // --- getCsvBatchApi ---
  describe('getCsvBatchApi', () => {
    it('calls GET /batch/{batchId}', async () => {
      mockGet.mockResolvedValue({
        name: 'B-1',
        id: 1,
        status: 'success',
        createdById: 5,
        createdTime: 1000,
        startTime: 1000,
        endTime: 2000,
        totalCount: 10,
        successRecordCount: 10,
        failedRecordCount: 0,
        message: '',
        importFileType: 'csv',
        model: 'user',
      })
      const result = await getCsvBatchApi(123)
      expect(mockGet).toHaveBeenCalledWith('/batch/123')
    })

    it('transforms response using transformCsvBatch', async () => {
      mockGet.mockResolvedValue({
        name: 'B-1',
        id: 1,
        status: 'pending',
        createdById: 2,
        createdTime: 500,
        startTime: 500,
        endTime: 600,
        totalCount: 5,
        successRecordCount: 3,
        failedRecordCount: 2,
        message: 'done',
        importFileType: 'csv',
        model: 'task',
      })
      const result = await getCsvBatchApi(1)
      expect(result.batchId).toBe(1)
      expect(result.batchNumber).toBe('B-1')
      expect(result.moduleName).toBe('task')
    })
  })

  // --- getCsvBatchesApi ---
  describe('getCsvBatchesApi', () => {
    const mockApiResponse = {
      objectList: [
        {
          name: 'B-10',
          id: 10,
          status: 'success',
          createdTime: 1000,
          totalCount: 20,
          successRecordCount: 18,
          failedRecordCount: 2,
          endTime: 2000,
          startTime: 1000,
          createdById: 3,
          discoveryType: null,
          ipRangeType: null,
          cloudType: null,
          privateCloudType: null,
          message: '',
          importFileType: 'csv',
          model: 'user',
        },
      ],
      totalCount: 1,
    }

    beforeEach(() => {
      mockPost.mockResolvedValue(mockApiResponse)
    })

    it('calls POST /{moduleName}/batch/search/byqual', async () => {
      await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        '/user/batch/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: { size: 10, offset: 0 },
          notify: false,
        })
      )
    })

    it('returns transformed items and total', async () => {
      const result = await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].batchNumber).toBe('B-10')
      expect(result.items[0].id).toBe(10)
      expect(result.total).toBe(1)
    })

    it('handles empty objectList gracefully', async () => {
      mockPost.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getCsvBatchesApi('generic', {}, 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    // Portal login
    it('uses /cportal/ prefix when isPortalLogin returns true', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        '/cportal/user/batch/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('does not use /cportal/ prefix when isPortalLogin returns false', async () => {
      mockIsPortalLogin.mockReturnValue(false)
      await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        '/user/batch/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    // User module qualification
    it('builds userType qualification for user module', async () => {
      await getCsvBatchesApi('user', { userType: 'requester' }, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'user.userType',
        'equal',
        'requester',
        'enum'
      )
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('sends qualDetails in body for user module', async () => {
      await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)
      const bodyArg = mockPost.mock.calls[0][1]
      expect(bodyArg).toHaveProperty('qualDetails')
      expect(bodyArg.qualDetails.type).toBe('FlatQualificationRest')
    })

    // User group module qualification (bulk group import)
    it('builds user.userType qualification for user_group module (requester)', async () => {
      await getCsvBatchesApi('user_group', { userType: 'requester' }, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        '/user_group/batch/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'user.userType',
        'equal',
        'requester',
        'enum'
      )
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('builds user.userType qualification for user_group module (technician)', async () => {
      await getCsvBatchesApi('user_group', { userType: 'technician' }, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'user.userType',
        'equal',
        'technician',
        'enum'
      )
      const bodyArg = mockPost.mock.calls[0][1]
      expect(bodyArg).toHaveProperty('qualDetails')
      expect(bodyArg.qualDetails.type).toBe('FlatQualificationRest')
    })

    // Asset group module (no qualification)
    it('sends empty body for asset_group module', async () => {
      await getCsvBatchesApi('asset_group', { userType: undefined }, 10, 0)
      expect(mockBuildRelational).not.toHaveBeenCalled()
      expect(mockPost).toHaveBeenCalledWith(
        '/asset_group/batch/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      const bodyArg = mockPost.mock.calls[0][1]
      expect(bodyArg).toEqual({})
    })

    // Category module qualification
    it('builds categoryParentModel qualification for category module', async () => {
      await getCsvBatchesApi('category', { userType: 'request' }, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'categoryParentModel',
        'equal',
        'request',
        'enum',
        'db'
      )
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('sends qualDetails in body for category module', async () => {
      await getCsvBatchesApi('category', { userType: 'problem' }, 10, 0)
      const bodyArg = mockPost.mock.calls[0][1]
      expect(bodyArg).toHaveProperty('qualDetails')
    })

    // Task module qualification
    it('builds projectId qualification for task module with projectId', async () => {
      await getCsvBatchesApi('task', { projectId: 999 }, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith('projectId', 'equal', 999, 'long', 'db')
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('does not build qualification for task module without projectId', async () => {
      await getCsvBatchesApi('task', {}, 10, 0)
      expect(mockBuildRelational).not.toHaveBeenCalled()
      const bodyArg = mockPost.mock.calls[0][1]
      expect(bodyArg.qualDetails).toBeUndefined()
    })

    // Generic module (no qualification)
    it('sends empty body for generic module', async () => {
      await getCsvBatchesApi('generic', {}, 10, 0)
      expect(mockBuildRelational).not.toHaveBeenCalled()
      const bodyArg = mockPost.mock.calls[0][1]
      expect(bodyArg).toEqual({})
    })

    // Pagination
    it('passes limit and offset as params', async () => {
      await getCsvBatchesApi('user', { userType: 'technician' }, 25, 50)
      const configArg = mockPost.mock.calls[0][2]
      expect(configArg.params).toEqual({ size: 25, offset: 50 })
    })

    it('passes notify: false', async () => {
      await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)
      const configArg = mockPost.mock.calls[0][2]
      expect(configArg.notify).toBe(false)
    })

    // Different module names
    it('works with different module names in URL', async () => {
      await getCsvBatchesApi('asset', {}, 10, 0)
      expect(mockPost).toHaveBeenCalledWith(
        '/asset/batch/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })
})
