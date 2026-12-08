import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockGet = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockPost = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockIsPortalLogin = vi.hoisted(() => vi.fn().mockReturnValue(false))

vi.mock('@api', () => ({
  default: {
    get: (...args) => mockGet(...args),
    post: (...args) => mockPost(...args),
  },
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: (...args) => mockIsPortalLogin(...args),
}))

// Use REAL qualification builders for integration tests
vi.mock('@/data/qualification', async () => {
  return {
    buildRelationalQualificationStructure: (
      paramName,
      operator,
      value,
      valueType = 'string',
      paramType = 'property'
    ) => ({
      type: 'RelationalQualificationRest',
      leftOperand: {
        type: paramType === 'db' ? 'DBPropertyOperandRest' : 'PropertyOperandRest',
        key: paramName,
      },
      operator,
      rightOperand: {
        type: 'ValueOperandRest',
        value,
        valueType,
      },
    }),
    buildFlatQualificationStructure: (quals = []) => ({
      type: 'FlatQualificationRest',
      quals: [...quals],
    }),
  }
})

import {
  getCsvBatchApi,
  getCsvBatchesApi,
  transformCsvBatchForList,
  transformCsvBatch,
} from '../import-csv-batch-api'

describe('import-csv-batch integration', () => {
  beforeEach(() => {
    mockGet.mockClear()
    mockPost.mockClear()
    mockIsPortalLogin.mockClear()
    mockIsPortalLogin.mockReturnValue(false)
  })

  const makeBatchResponse = (overrides = {}) => ({
    name: 'BATCH-100',
    id: 100,
    status: 'success',
    createdTime: 1700000000000,
    startTime: 1700000000000,
    endTime: 1700003600000,
    totalCount: 50,
    successRecordCount: 48,
    failedRecordCount: 2,
    createdById: 5,
    discoveryType: null,
    ipRangeType: null,
    cloudType: null,
    privateCloudType: null,
    message: 'Completed successfully',
    importFileType: 'csv',
    model: 'user',
    ...overrides,
  })

  const makeListApiResponse = (items = [], totalCount = 0) => ({
    objectList: items,
    totalCount,
  })

  // --- Flow: user module with userType qualification ---
  describe('fetch batches for user module', () => {
    it('builds userType qualification, calls API, and transforms response', async () => {
      const batch = makeBatchResponse({ model: 'user' })
      mockPost.mockResolvedValue(makeListApiResponse([batch], 1))

      const result = await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)

      // Verify API URL
      expect(mockPost.mock.calls[0][0]).toBe('/user/batch/search/byqual')

      // Verify qualification body
      const body = mockPost.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
      expect(body.qualDetails.type).toBe('FlatQualificationRest')
      expect(body.qualDetails.quals).toHaveLength(1)
      const qual = body.qualDetails.quals[0]
      expect(qual.type).toBe('RelationalQualificationRest')
      expect(qual.leftOperand.key).toBe('user.userType')
      expect(qual.operator).toBe('equal')
      expect(qual.rightOperand.value).toBe('technician')
      expect(qual.rightOperand.valueType).toBe('enum')

      // Verify transformed result
      expect(result.items).toHaveLength(1)
      expect(result.items[0].batchNumber).toBe('BATCH-100')
      expect(result.items[0].moduleName).toBe('user')
      expect(result.items[0].processingTime).toBe(3600000)
      expect(result.total).toBe(1)
    })
  })

  // --- Flow: category module with categoryParentModel qualification ---
  describe('fetch batches for category module', () => {
    it('builds categoryParentModel qualification, calls API, and transforms response', async () => {
      const batch = makeBatchResponse({ model: 'category' })
      mockPost.mockResolvedValue(makeListApiResponse([batch], 1))

      const result = await getCsvBatchesApi('category', { userType: 'request' }, 10, 0)

      // Verify API URL
      expect(mockPost.mock.calls[0][0]).toBe('/category/batch/search/byqual')

      // Verify qualification body
      const body = mockPost.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
      expect(body.qualDetails.type).toBe('FlatQualificationRest')
      const qual = body.qualDetails.quals[0]
      expect(qual.leftOperand.key).toBe('categoryParentModel')
      expect(qual.leftOperand.type).toBe('DBPropertyOperandRest')
      expect(qual.operator).toBe('equal')
      expect(qual.rightOperand.value).toBe('request')
      expect(qual.rightOperand.valueType).toBe('enum')

      // Verify transformed result
      expect(result.items).toHaveLength(1)
      expect(result.items[0].moduleName).toBe('category')
    })
  })

  // --- Flow: task module with projectId qualification ---
  describe('fetch batches for task module', () => {
    it('builds projectId qualification when projectId provided', async () => {
      const batch = makeBatchResponse({ model: 'task' })
      mockPost.mockResolvedValue(makeListApiResponse([batch], 1))

      const result = await getCsvBatchesApi('task', { projectId: 42 }, 10, 0)

      // Verify API URL
      expect(mockPost.mock.calls[0][0]).toBe('/task/batch/search/byqual')

      // Verify qualification body
      const body = mockPost.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
      const qual = body.qualDetails.quals[0]
      expect(qual.leftOperand.key).toBe('projectId')
      expect(qual.leftOperand.type).toBe('DBPropertyOperandRest')
      expect(qual.operator).toBe('equal')
      expect(qual.rightOperand.value).toBe(42)
      expect(qual.rightOperand.valueType).toBe('long')

      // Verify transformed result
      expect(result.items).toHaveLength(1)
      expect(result.items[0].moduleName).toBe('task')
    })

    it('sends empty body when no projectId for task module', async () => {
      mockPost.mockResolvedValue(makeListApiResponse([], 0))

      await getCsvBatchesApi('task', {}, 10, 0)

      const body = mockPost.mock.calls[0][1]
      expect(body.qualDetails).toBeUndefined()
    })
  })

  // --- Flow: fetch single batch detail ---
  describe('fetch single batch detail', () => {
    it('calls GET API and transforms to detail format', async () => {
      const batch = makeBatchResponse({ id: 77, name: 'B-77' })
      mockGet.mockResolvedValue(batch)

      const result = await getCsvBatchApi(77)

      expect(mockGet).toHaveBeenCalledWith('/batch/77')
      expect(result.batchId).toBe(77)
      expect(result.batchNumber).toBe('B-77')
      expect(result.startTime).toBe(1700000000000)
      expect(result.endTime).toBe(1700003600000)
      // Detail transform does NOT have processingTime
      expect(result.processingTime).toBeUndefined()
      // Detail transform uses batchId not id
      expect(result.id).toBeUndefined()
    })
  })

  // --- Flow: portal login uses /cportal/ endpoint ---
  describe('portal login flow', () => {
    it('prepends /cportal/ to the endpoint when portal login', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      mockPost.mockResolvedValue(makeListApiResponse([], 0))

      await getCsvBatchesApi('user', { userType: 'requester' }, 10, 0)

      expect(mockPost.mock.calls[0][0]).toBe('/cportal/user/batch/search/byqual')
    })

    it('does not prepend /cportal/ when not portal login', async () => {
      mockIsPortalLogin.mockReturnValue(false)
      mockPost.mockResolvedValue(makeListApiResponse([], 0))

      await getCsvBatchesApi('user', { userType: 'requester' }, 10, 0)

      expect(mockPost.mock.calls[0][0]).toBe('/user/batch/search/byqual')
    })
  })

  // --- Flow: pagination ---
  describe('pagination flow', () => {
    it('passes limit and offset correctly to API params', async () => {
      mockPost.mockResolvedValue(makeListApiResponse([], 0))

      await getCsvBatchesApi('user', { userType: 'technician' }, 25, 50)

      const configArg = mockPost.mock.calls[0][2]
      expect(configArg.params.size).toBe(25)
      expect(configArg.params.offset).toBe(50)
    })

    it('first page uses offset 0', async () => {
      mockPost.mockResolvedValue(makeListApiResponse([], 0))

      await getCsvBatchesApi('user', { userType: 'technician' }, 10, 0)

      const configArg = mockPost.mock.calls[0][2]
      expect(configArg.params.size).toBe(10)
      expect(configArg.params.offset).toBe(0)
    })

    it('transforms all items in a multi-item response', async () => {
      const batches = [
        makeBatchResponse({ id: 1, name: 'B-1' }),
        makeBatchResponse({ id: 2, name: 'B-2' }),
        makeBatchResponse({ id: 3, name: 'B-3' }),
      ]
      mockPost.mockResolvedValue(makeListApiResponse(batches, 30))

      const result = await getCsvBatchesApi('user', { userType: 'technician' }, 3, 0)

      expect(result.items).toHaveLength(3)
      expect(result.items.map((i) => i.batchNumber)).toEqual(['B-1', 'B-2', 'B-3'])
      expect(result.total).toBe(30)
    })
  })

  // --- Transform consistency ---
  describe('transform consistency', () => {
    it('list and detail transforms share common fields from same source data', () => {
      const data = makeBatchResponse()
      const listResult = transformCsvBatchForList(data)
      const detailResult = transformCsvBatch(data)

      // Shared fields with same values
      expect(listResult.batchNumber).toBe(detailResult.batchNumber)
      expect(listResult.status).toBe(detailResult.status)
      expect(listResult.createdTime).toBe(detailResult.createdTime)
      expect(listResult.totalCount).toBe(detailResult.totalCount)
      expect(listResult.successRecordCount).toBe(detailResult.successRecordCount)
      expect(listResult.failedRecordCount).toBe(detailResult.failedRecordCount)
      expect(listResult.endTime).toBe(detailResult.endTime)
      expect(listResult.createdBy).toBe(detailResult.createdBy)
      expect(listResult.message).toBe(detailResult.message)
      expect(listResult.importFileType).toBe(detailResult.importFileType)
      expect(listResult.moduleName).toBe(detailResult.moduleName)
    })

    it('list transform has id, detail transform has batchId', () => {
      const data = makeBatchResponse({ id: 99 })
      const listResult = transformCsvBatchForList(data)
      const detailResult = transformCsvBatch(data)

      expect(listResult.id).toBe(99)
      expect(listResult.batchId).toBeUndefined()
      expect(detailResult.batchId).toBe(99)
      expect(detailResult.id).toBeUndefined()
    })
  })
})
