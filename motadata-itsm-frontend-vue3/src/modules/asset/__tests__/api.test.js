import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- top-level mocks ----
vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({ id: 1 }),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => quals),
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => ({ ...d, assetTransformed: true })),
}))

vi.mock('@data/software-meter', () => ({
  transformSoftwareMeter: vi.fn((d) => ({ ...d, meterTransformed: true })),
  transformSoftwareMeterForServer: vi.fn((d) => ({
    name: d.name,
    serverFormat: true,
  })),
}))

vi.mock('@data/discovery-agents', () => ({
  transformDiscoveryAgents: vi.fn((d) => ({ ...d, agentTransformed: true })),
}))

// ---- imports (after mocks) ----
import api from '@api'

import {
  transformQuantity,
  transformQuantityForServer,
  getQuantitiesApi,
  createQuantityApi,
  updateQuantityApi,
  bulkDeleteApi as quantityBulkDeleteApi,
} from '../api/quantity-api'

import {
  transformAllocation,
  transformAllocationForServer,
  getAllocationsApi,
  createAllocationApi,
  updateAllocationApi,
  bulkDeleteApi as allocationBulkDeleteApi,
} from '../api/allocation-api'

import {
  agentSearchByQaul,
  getAgentBasedSoftwareMetersApi,
  getSoftwareMeterAgentsApi,
  getSoftwareMeterApi,
  createSoftwareMeterApi,
  removeSoftwareMeterApi,
  updateSoftwareMeterApi,
  toggleSoftwareMeterApi,
  getSoftwareUsageApi,
  resetSoftwareMeterApi,
  removeSoftwareMeterAgentApi,
  bulkDeleteSoftwareMeterAgentApi,
} from '../software-meter-api'

// ---- setup ----
beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
  api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
  api.patch.mockResolvedValue({ id: 1 })
  api.delete.mockResolvedValue({})
})

// ===========================================================================
// quantity-api.js
// ===========================================================================
describe('quantity-api', () => {
  // ---- transformQuantity ----
  describe('transformQuantity', () => {
    it('maps raw server fields to client fields', () => {
      const raw = {
        id: 10,
        quantity: 5,
        purchaseDate: '2024-01-01',
        currencyId: 1,
        purchaseCost: 100,
        expiryDate: '2025-01-01',
        vendorId: 2,
        barCode: 'BC123',
        fileAttachments: ['file1'],
        description: 'test desc',
        createdById: 99,
        createdTime: 1700000000,
        updatedTime: 1700001000,
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformQuantity(raw)
      expect(result).toEqual({
        id: 10,
        quantity: 5,
        purchaseDate: '2024-01-01',
        currencyId: 1,
        purchaseCost: 100,
        expiryDate: '2025-01-01',
        vendorId: 2,
        barCode: 'BC123',
        fileAttachments: ['file1'],
        description: 'test desc',
        createdBy: 99,
        createdAt: 1700000000,
        updatedAt: 1700001000,
        canDelete: true,
        canEdit: false,
      })
    })

    it('handles missing optional fields gracefully', () => {
      const result = transformQuantity({ id: 1 })
      expect(result.id).toBe(1)
      expect(result.quantity).toBeUndefined()
      expect(result.createdBy).toBeUndefined()
    })
  })

  // ---- transformQuantityForServer ----
  describe('transformQuantityForServer', () => {
    it('picks only server-relevant fields', () => {
      const input = {
        quantity: 3,
        purchaseDate: '2024-06-01',
        currencyId: 1,
        purchaseCost: 50,
        expiryDate: '2025-06-01',
        vendorId: 7,
        barCode: 'XYZ',
        fileAttachments: [],
        description: 'note',
        // client-only fields that should NOT appear
        id: 99,
        createdBy: 1,
        canDelete: true,
      }
      const result = transformQuantityForServer(input)
      expect(result).toEqual({
        quantity: 3,
        purchaseDate: '2024-06-01',
        currencyId: 1,
        purchaseCost: 50,
        expiryDate: '2025-06-01',
        vendorId: 7,
        barCode: 'XYZ',
        fileAttachments: [],
        description: 'note',
      })
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('createdBy')
      expect(result).not.toHaveProperty('canDelete')
    })
  })

  // ---- getQuantitiesApi ----
  describe('getQuantitiesApi', () => {
    it('calls api.get with correct URL and params', async () => {
      await getQuantitiesApi(42, 25, 10)
      expect(api.get).toHaveBeenCalledWith(
        '/asset_consumable/42/quantity',
        expect.objectContaining({
          params: { offset: 10, size: 25 },
          notify: false,
        })
      )
    })

    it('defaults offset to 0 and size to 1000 when omitted', async () => {
      await getQuantitiesApi(1)
      expect(api.get).toHaveBeenCalledWith(
        '/asset_consumable/1/quantity',
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('returns transformed items and total', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, quantity: 5 }],
        totalCount: 1,
      })
      const result = await getQuantitiesApi(1, 25, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].id).toBe(1)
      expect(result.total).toBe(1)
    })

    it('handles null objectList', async () => {
      api.get.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getQuantitiesApi(1, 25, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  // ---- createQuantityApi ----
  describe('createQuantityApi', () => {
    it('calls api.post with correct URL and transformed body', async () => {
      api.post.mockResolvedValueOnce({ id: 1, quantity: 3 })
      const data = { quantity: 3, description: 'new' }
      await createQuantityApi(42, data)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_consumable/42/quantity',
        expect.objectContaining({ quantity: 3, description: 'new' }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response using transformQuantity', async () => {
      api.post.mockResolvedValueOnce({ id: 10, quantity: 2, createdById: 5 })
      const result = await createQuantityApi(1, { quantity: 2 })
      expect(result.id).toBe(10)
      expect(result.createdBy).toBe(5)
    })
  })

  // ---- updateQuantityApi ----
  describe('updateQuantityApi', () => {
    it('calls api.patch with correct URL including quantity id', async () => {
      api.patch.mockResolvedValueOnce({ id: 7, quantity: 10 })
      await updateQuantityApi(42, { id: 7, quantity: 10, description: 'upd' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_consumable/42/quantity/7',
        expect.objectContaining({ quantity: 10, description: 'upd' }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response using transformQuantity', async () => {
      api.patch.mockResolvedValueOnce({ id: 7, quantity: 10, updatedTime: 123 })
      const result = await updateQuantityApi(1, { id: 7, quantity: 10 })
      expect(result.updatedAt).toBe(123)
    })
  })

  // ---- bulkDeleteApi (quantity) ----
  describe('bulkDeleteApi (quantity)', () => {
    it('calls api.delete with correct URL and objectIds payload', async () => {
      await quantityBulkDeleteApi(42, [1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_consumable/42/quantity/bulk/delete',
        { data: { objectIds: [1, 2, 3] } },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})

// ===========================================================================
// allocation-api.js
// ===========================================================================
describe('allocation-api', () => {
  // ---- transformAllocation ----
  describe('transformAllocation', () => {
    it('maps raw server fields to client fields', () => {
      const raw = {
        id: 20,
        statusId: 7,
        quantity: 3,
        targetType: 'user',
        allocatedUserId: 10,
        locationId: 5,
        departmentId: 8,
        assetId: 100,
        description: 'alloc desc',
        issuedDate: 1700000500,
        createdById: 55,
        createdTime: 1700000000,
        updatedTime: 1700001000,
        deleteableOob: true,
        updatebleOob: true,
      }
      const result = transformAllocation(raw)
      expect(result).toEqual({
        id: 20,
        statusId: 7,
        quantity: 3,
        targetType: 'user',
        allocatedUserId: 10,
        locationId: 5,
        departmentId: 8,
        assetId: 100,
        description: 'alloc desc',
        issuedDate: 1700000500,
        createdBy: 55,
        updatedAt: 1700001000,
        canDelete: true,
        canEdit: true,
      })
    })

    it('handles missing optional fields gracefully', () => {
      const result = transformAllocation({ id: 1 })
      expect(result.id).toBe(1)
      expect(result.statusId).toBeUndefined()
    })
  })

  // ---- transformAllocationForServer ----
  describe('transformAllocationForServer', () => {
    it('picks only server-relevant fields', () => {
      const input = {
        statusId: 7,
        quantity: 2,
        targetType: 'department',
        allocatedUserId: 10,
        locationId: 5,
        departmentId: 8,
        assetId: 100,
        assetTypeId: 15,
        description: 'desc',
        issuedDate: 1700000500,
        // client-only fields that should NOT appear
        id: 20,
        createdBy: 55,
        canDelete: true,
      }
      const result = transformAllocationForServer(input)
      expect(result).toEqual({
        statusId: 7,
        quantity: 2,
        targetType: 'department',
        allocatedUserId: 10,
        locationId: 5,
        departmentId: 8,
        assetId: 100,
        assetTypeId: 15,
        description: 'desc',
        issuedDate: 1700000500,
      })
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('createdBy')
      expect(result).not.toHaveProperty('canDelete')
    })
  })

  // ---- getAllocationsApi ----
  describe('getAllocationsApi', () => {
    it('calls api.get with correct URL and params', async () => {
      await getAllocationsApi(42, 25, 10)
      expect(api.get).toHaveBeenCalledWith(
        '/asset_consumable/42/allocation',
        expect.objectContaining({
          params: { offset: 10, size: 25 },
          notify: false,
        })
      )
    })

    it('defaults offset to 0 and size to 1000 when omitted', async () => {
      await getAllocationsApi(1)
      expect(api.get).toHaveBeenCalledWith(
        '/asset_consumable/1/allocation',
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('returns transformed items and total', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, statusId: 7 }],
        totalCount: 1,
      })
      const result = await getAllocationsApi(1, 25, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].id).toBe(1)
      expect(result.total).toBe(1)
    })

    it('handles null objectList', async () => {
      api.get.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getAllocationsApi(1, 25, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  // ---- createAllocationApi ----
  describe('createAllocationApi', () => {
    it('calls api.post with correct URL and transformed body', async () => {
      api.post.mockResolvedValueOnce({ id: 1, statusId: 7 })
      const data = { statusId: 7, quantity: 2, assetId: 100 }
      await createAllocationApi(42, data)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_consumable/42/allocation',
        expect.objectContaining({ statusId: 7, quantity: 2 }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response using transformAllocation', async () => {
      api.post.mockResolvedValueOnce({
        id: 10,
        statusId: 7,
        createdById: 5,
      })
      const result = await createAllocationApi(1, { statusId: 7 })
      expect(result.id).toBe(10)
      expect(result.createdBy).toBe(5)
    })
  })

  // ---- updateAllocationApi ----
  describe('updateAllocationApi', () => {
    it('calls api.patch with correct URL including allocation id', async () => {
      api.patch.mockResolvedValueOnce({ id: 7, statusId: 9 })
      await updateAllocationApi(42, {
        id: 7,
        statusId: 9,
        quantity: 1,
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_consumable/42/allocation/7',
        expect.objectContaining({ statusId: 9, quantity: 1 }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response using transformAllocation', async () => {
      api.patch.mockResolvedValueOnce({
        id: 7,
        statusId: 9,
        updatedTime: 456,
      })
      const result = await updateAllocationApi(1, { id: 7, statusId: 9 })
      expect(result.updatedAt).toBe(456)
    })
  })

  // ---- bulkDeleteApi (allocation) ----
  describe('bulkDeleteApi (allocation)', () => {
    it('calls api.delete with correct URL and objectIds payload', async () => {
      await allocationBulkDeleteApi(42, [10, 20])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_consumable/42/allocation/bulk/delete',
        { data: { objectIds: [10, 20] } },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})

// ===========================================================================
// software-meter-api.js
// ===========================================================================
describe('software-meter-api', () => {
  // ---- agentSearchByQaul ----
  describe('agentSearchByQaul', () => {
    it('calls api.post to /asset_software/swMeter/search/byqual', async () => {
      await agentSearchByQaul({}, 25, 10)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: expect.objectContaining({ offset: 10, size: 25 }),
          notify: false,
        })
      )
    })

    it('passes qualDetails when quals are provided', async () => {
      const searchCriteria = { quals: [{ field: 'name', op: 'eq', value: 'x' }] }
      await agentSearchByQaul(searchCriteria, 25, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        { qualDetails: expect.any(Array) },
        expect.any(Object)
      )
    })

    it('includes sort_by param when sortedColumn is provided', async () => {
      await agentSearchByQaul({}, 25, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name' }),
        })
      )
    })

    it('does not include sort_by param when sortedColumn is not provided', async () => {
      await agentSearchByQaul({}, 25, 0)
      const callParams = api.post.mock.calls[0][2].params
      expect(callParams).not.toHaveProperty('sort_by')
    })

    it('defaults offset to 0 and size to 1000 when omitted', async () => {
      await agentSearchByQaul({})
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
        })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'SW1' }],
        totalCount: 1,
      })
      const result = await agentSearchByQaul({}, 25, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].assetTransformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await agentSearchByQaul({}, 25, 0)
      expect(result.items).toEqual([])
    })

    it('handles null searchCriteria', async () => {
      await agentSearchByQaul(null, 25, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })
  })

  // ---- getAgentBasedSoftwareMetersApi ----
  describe('getAgentBasedSoftwareMetersApi', () => {
    it('calls api.post with correct URL including assetId', async () => {
      await getAgentBasedSoftwareMetersApi(99, {}, 25, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/software_asset/99/installation/agent/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 25 }),
          notify: false,
        })
      )
    })

    it('passes qualDetails when quals are provided', async () => {
      const criteria = { quals: [{ field: 'x', op: 'eq', value: 'y' }] }
      await getAgentBasedSoftwareMetersApi(1, criteria, 25, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/software_asset/1/installation/agent/search/byqual',
        { qualDetails: expect.any(Array) },
        expect.any(Object)
      )
    })

    it('merges additionalParams into request params', async () => {
      await getAgentBasedSoftwareMetersApi(1, {}, 25, 0, { extra: 'param' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ extra: 'param' }),
        })
      )
    })

    it('returns items transformed with transformDiscoveryAgents', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAgentBasedSoftwareMetersApi(1, {}, 25, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].agentTransformed).toBe(true)
      expect(result.total).toBe(1)
    })
  })

  // ---- getSoftwareMeterAgentsApi ----
  describe('getSoftwareMeterAgentsApi', () => {
    it('calls api.post with correct URL including assetId', async () => {
      await getSoftwareMeterAgentsApi({}, 55, 25, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/55/swMeter/getAgents',
        { qualDetails: undefined },
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 25 }),
          notify: false,
        })
      )
    })

    it('returns items with extra usage fields', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
        usageCount: 10,
        usageDuration: 3600,
        lastUsedTime: 1700000000,
      })
      const result = await getSoftwareMeterAgentsApi({}, 55, 25, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].agentTransformed).toBe(true)
      expect(result.total).toBe(1)
      expect(result.usageCount).toBe(10)
      expect(result.usageDuration).toBe(3600)
      expect(result.lastUsedTime).toBe(1700000000)
    })
  })

  // ---- getSoftwareMeterApi ----
  describe('getSoftwareMeterApi', () => {
    it('calls api.get with correct URL', async () => {
      await getSoftwareMeterApi(77)
      expect(api.get).toHaveBeenCalledWith('/asset_software/77/swMeter', {
        notify: false,
      })
    })

    it('returns the raw response from api.get', async () => {
      const mockData = { id: 77, enabled: true }
      api.get.mockResolvedValueOnce(mockData)
      const result = await getSoftwareMeterApi(77)
      expect(result).toEqual(mockData)
    })
  })

  // ---- createSoftwareMeterApi ----
  describe('createSoftwareMeterApi', () => {
    it('calls api.post with correct URL and transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1, name: 'Meter' })
      await createSoftwareMeterApi(88, { name: 'Meter' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/88/swMeter',
        expect.objectContaining({ serverFormat: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformSoftwareMeter', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createSoftwareMeterApi(1, { name: 'Meter' })
      expect(result.meterTransformed).toBe(true)
    })
  })

  // ---- removeSoftwareMeterApi ----
  describe('removeSoftwareMeterApi', () => {
    it('calls api.delete with correct URL', async () => {
      await removeSoftwareMeterApi(88)
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_software/88/swMeter',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // ---- updateSoftwareMeterApi ----
  describe('updateSoftwareMeterApi', () => {
    it('calls api.patch with correct URL and transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateSoftwareMeterApi(88, { name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_software/88/swMeter',
        expect.objectContaining({ serverFormat: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformSoftwareMeter', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateSoftwareMeterApi(1, { name: 'Updated' })
      expect(result.meterTransformed).toBe(true)
    })
  })

  // ---- toggleSoftwareMeterApi ----
  describe('toggleSoftwareMeterApi', () => {
    it('calls api.patch with correct URL and raw data (no transform)', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, enabled: false })
      await toggleSoftwareMeterApi(88, { enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_software/88/swMeter',
        { enabled: false },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformSoftwareMeter', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, enabled: false })
      const result = await toggleSoftwareMeterApi(1, { enabled: false })
      expect(result.meterTransformed).toBe(true)
    })
  })

  // ---- getSoftwareUsageApi ----
  describe('getSoftwareUsageApi', () => {
    it('calls api.post with correct URL including assetId and agentId', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], usageDuration: 0 })
      await getSoftwareUsageApi(88, 33, {
        startDate: '2024-01-01',
        endDate: '2024-12-31',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/swUsage/asset_software/88/agent/33',
        {},
        expect.objectContaining({
          params: { startDate: '2024-01-01', endDate: '2024-12-31' },
          notify: false,
        })
      )
    })

    it('returns items with generated ids and usageDuration', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ name: 'usage1' }, { name: 'usage2' }],
        usageDuration: 7200,
      })
      const result = await getSoftwareUsageApi(1, 2, {
        startDate: '2024-01-01',
        endDate: '2024-12-31',
      })
      expect(result.items).toHaveLength(2)
      expect(result.items[0].id).toBe('mock-id')
      expect(result.items[0].name).toBe('usage1')
      expect(result.usageDuration).toBe(7200)
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: null,
        usageDuration: 0,
      })
      const result = await getSoftwareUsageApi(1, 2, {
        startDate: '2024-01-01',
        endDate: '2024-12-31',
      })
      expect(result.items).toEqual([])
    })
  })

  // ---- resetSoftwareMeterApi ----
  describe('resetSoftwareMeterApi', () => {
    it('calls api.post to the reset endpoint', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await resetSoftwareMeterApi(88)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/88/swMeter/reset',
        {},
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformSoftwareMeter', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await resetSoftwareMeterApi(1)
      expect(result.meterTransformed).toBe(true)
    })
  })

  // ---- removeSoftwareMeterAgentApi ----
  describe('removeSoftwareMeterAgentApi', () => {
    it('calls api.delete with correct URL including assetId and agentId', async () => {
      await removeSoftwareMeterAgentApi(88, 33)
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_software/88/swMeter/33',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // ---- bulkDeleteSoftwareMeterAgentApi ----
  describe('bulkDeleteSoftwareMeterAgentApi', () => {
    it('calls api.delete with correct URL and objectIds payload', async () => {
      await bulkDeleteSoftwareMeterAgentApi(88, [1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_software/88/swMeter/bulk/delete',
        expect.objectContaining({
          data: { objectIds: [1, 2, 3] },
          message: expect.any(String),
        })
      )
    })
  })
})
