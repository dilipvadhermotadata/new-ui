import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- top-level mocks ----
vi.mock('@api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: {} })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    put: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
    patch: vi.fn(() => Promise.resolve({ data: {} })),
  },
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'generated-id-123'),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => vi.fn((key) => key)),
  getRootPluaralTranslator: vi.fn(() => vi.fn((key) => key)),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flatQuals: quals })),
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => ({ ...d, listTransformed: true })),
}))

vi.mock('@data/software-meter', () => ({
  transformSoftwareMeter: vi.fn((d) => ({ ...d, meterTransformed: true })),
  transformSoftwareMeterForServer: vi.fn((d) => ({ ...d, serverTransformed: true })),
}))

vi.mock('@data/discovery-agents', () => ({
  transformDiscoveryAgents: vi.fn((d) => ({ ...d, agentTransformed: true })),
}))

import api from '@api'
import { buildFlatQualificationStructure } from '@data/qualification'
import { transformAssetForList } from '@data/asset'
import { transformSoftwareMeter, transformSoftwareMeterForServer } from '@data/software-meter'
import { transformDiscoveryAgents } from '@data/discovery-agents'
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

describe('software-meter-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // -------------------------------------------------------------------------
  describe('agentSearchByQaul', () => {
    it('POSTs to the correct URL with default params when no args given', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await agentSearchByQaul()
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('passes quals through buildFlatQualificationStructure when present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 5 })
      const searchCriteria = { quals: [{ field: 'name', value: 'test' }] }
      await agentSearchByQaul(searchCriteria, 50, 10)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(searchCriteria.quals)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        { qualDetails: { flatQuals: searchCriteria.quals } },
        expect.objectContaining({ params: { offset: 10, size: 50 } })
      )
    })

    it('includes sort_by in params when sortedColumn is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await agentSearchByQaul(null, 20, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/swMeter/search/byqual',
        expect.anything(),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'name' }) })
      )
    })

    it('maps objectList items through transformAssetForList and returns total', async () => {
      const rawItems = [{ id: 1 }, { id: 2 }]
      api.post.mockResolvedValueOnce({ objectList: rawItems, totalCount: 2 })
      const result = await agentSearchByQaul()
      expect(transformAssetForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toMatchObject({ id: 1, listTransformed: true })
      expect(result.total).toBe(2)
    })

    it('returns empty items array when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await agentSearchByQaul()
      expect(result.items).toEqual([])
    })
  })

  // -------------------------------------------------------------------------
  describe('getAgentBasedSoftwareMetersApi', () => {
    it('POSTs to the correct URL with assetId', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedSoftwareMetersApi(42)
      expect(api.post).toHaveBeenCalledWith(
        '/software_asset/42/installation/agent/search/byqual',
        expect.anything(),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('merges additionalParams into query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedSoftwareMetersApi(1, null, 10, 5, { filter: 'active' })
      expect(api.post).toHaveBeenCalledWith(
        '/software_asset/1/installation/agent/search/byqual',
        expect.anything(),
        expect.objectContaining({ params: { offset: 5, size: 10, filter: 'active' } })
      )
    })

    it('maps objectList through transformDiscoveryAgents', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 10 }], totalCount: 1 })
      const result = await getAgentBasedSoftwareMetersApi(1)
      expect(transformDiscoveryAgents).toHaveBeenCalled()
      expect(result.items[0]).toMatchObject({ id: 10, agentTransformed: true })
      expect(result.total).toBe(1)
    })

    it('sends qualDetails when quals are provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const searchCriteria = { quals: [{ field: 'type', value: 'agent' }] }
      await getAgentBasedSoftwareMetersApi(5, searchCriteria)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(searchCriteria.quals)
    })
  })

  // -------------------------------------------------------------------------
  describe('getSoftwareMeterAgentsApi', () => {
    it('POSTs to the correct URL', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSoftwareMeterAgentsApi(null, 99)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/99/swMeter/getAgents',
        expect.anything(),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('returns usageCount, usageDuration and lastUsedTime from response', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [],
        totalCount: 0,
        usageCount: 7,
        usageDuration: 3600,
        lastUsedTime: 1700000000,
      })
      const result = await getSoftwareMeterAgentsApi(null, 1)
      expect(result.usageCount).toBe(7)
      expect(result.usageDuration).toBe(3600)
      expect(result.lastUsedTime).toBe(1700000000)
    })

    it('maps agents through transformDiscoveryAgents', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 5 }], totalCount: 1 })
      const result = await getSoftwareMeterAgentsApi(null, 1)
      expect(result.items[0]).toMatchObject({ id: 5, agentTransformed: true })
    })
  })

  // -------------------------------------------------------------------------
  describe('getSoftwareMeterApi', () => {
    it('GETs from the correct URL', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'meter' })
      await getSoftwareMeterApi(77)
      expect(api.get).toHaveBeenCalledWith('/asset_software/77/swMeter', { notify: false })
    })

    it('returns the raw API response', async () => {
      const meterData = { id: 77, name: 'Test Meter' }
      api.get.mockResolvedValueOnce(meterData)
      const result = await getSoftwareMeterApi(77)
      expect(result).toEqual(meterData)
    })
  })

  // -------------------------------------------------------------------------
  describe('createSoftwareMeterApi', () => {
    it('POSTs to the correct URL with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const meterData = { name: 'New Meter', description: 'desc' }
      await createSoftwareMeterApi(10, meterData)
      expect(transformSoftwareMeterForServer).toHaveBeenCalledWith(meterData)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/10/swMeter',
        expect.objectContaining({ serverTransformed: true }),
        expect.anything()
      )
    })

    it('returns result transformed through transformSoftwareMeter', async () => {
      api.post.mockResolvedValueOnce({ id: 1, name: 'meter' })
      const result = await createSoftwareMeterApi(10, { name: 'meter' })
      expect(transformSoftwareMeter).toHaveBeenCalledWith({ id: 1, name: 'meter' })
      expect(result).toMatchObject({ meterTransformed: true })
    })
  })

  // -------------------------------------------------------------------------
  describe('removeSoftwareMeterApi', () => {
    it('DELETEs the correct URL', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeSoftwareMeterApi(55)
      expect(api.delete).toHaveBeenCalledWith('/asset_software/55/swMeter', expect.anything())
    })
  })

  // -------------------------------------------------------------------------
  describe('updateSoftwareMeterApi', () => {
    it('PATCHes the correct URL with server-transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const meterData = { name: 'Updated', description: 'new desc' }
      await updateSoftwareMeterApi(20, meterData)
      expect(transformSoftwareMeterForServer).toHaveBeenCalledWith(meterData)
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_software/20/swMeter',
        expect.objectContaining({ serverTransformed: true }),
        expect.anything()
      )
    })

    it('returns result transformed through transformSoftwareMeter', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateSoftwareMeterApi(20, { name: 'Updated' })
      expect(transformSoftwareMeter).toHaveBeenCalled()
      expect(result).toMatchObject({ meterTransformed: true })
    })
  })

  // -------------------------------------------------------------------------
  describe('toggleSoftwareMeterApi', () => {
    it('PATCHes the correct URL with raw data (no server transform)', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const toggleData = { disabled: true }
      await toggleSoftwareMeterApi(30, toggleData)
      expect(api.patch).toHaveBeenCalledWith(
        '/asset_software/30/swMeter',
        toggleData,
        expect.anything()
      )
      // toggleSoftwareMeterApi does NOT call transformSoftwareMeterForServer
      expect(transformSoftwareMeterForServer).not.toHaveBeenCalled()
    })

    it('returns result transformed through transformSoftwareMeter', async () => {
      api.patch.mockResolvedValueOnce({ id: 2 })
      const result = await toggleSoftwareMeterApi(30, { disabled: false })
      expect(transformSoftwareMeter).toHaveBeenCalled()
      expect(result).toMatchObject({ meterTransformed: true })
    })
  })

  // -------------------------------------------------------------------------
  describe('getSoftwareUsageApi', () => {
    it('POSTs to the correct URL with startDate and endDate params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], usageDuration: 0 })
      const dateRange = { startDate: 1700000000, endDate: 1700086400 }
      await getSoftwareUsageApi(5, 10, dateRange)
      expect(api.post).toHaveBeenCalledWith(
        '/swUsage/asset_software/5/agent/10',
        {},
        expect.objectContaining({
          params: { startDate: dateRange.startDate, endDate: dateRange.endDate },
        })
      )
    })

    it('maps items and generates an id for each entry', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ duration: 60 }, { duration: 120 }],
        usageDuration: 180,
      })
      const result = await getSoftwareUsageApi(5, 10, { startDate: 0, endDate: 0 })
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toMatchObject({ duration: 60, id: 'generated-id-123' })
      expect(result.usageDuration).toBe(180)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ usageDuration: 0 })
      const result = await getSoftwareUsageApi(1, 2, { startDate: 0, endDate: 0 })
      expect(result.items).toEqual([])
    })
  })

  // -------------------------------------------------------------------------
  describe('resetSoftwareMeterApi', () => {
    it('POSTs to the reset endpoint with empty body', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await resetSoftwareMeterApi(8)
      expect(api.post).toHaveBeenCalledWith(
        '/asset_software/8/swMeter/reset',
        {},
        expect.anything()
      )
    })

    it('returns result transformed through transformSoftwareMeter', async () => {
      api.post.mockResolvedValueOnce({ id: 8 })
      const result = await resetSoftwareMeterApi(8)
      expect(transformSoftwareMeter).toHaveBeenCalled()
      expect(result).toMatchObject({ meterTransformed: true })
    })
  })

  // -------------------------------------------------------------------------
  describe('removeSoftwareMeterAgentApi', () => {
    it('DELETEs the correct URL with assetId and agentId', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeSoftwareMeterAgentApi(15, 33)
      expect(api.delete).toHaveBeenCalledWith('/asset_software/15/swMeter/33', expect.anything())
    })
  })

  // -------------------------------------------------------------------------
  describe('bulkDeleteSoftwareMeterAgentApi', () => {
    it('DELETEs the bulk endpoint with objectIds in data', async () => {
      api.delete.mockResolvedValueOnce({})
      const agentIds = [1, 2, 3]
      await bulkDeleteSoftwareMeterAgentApi(7, agentIds)
      expect(api.delete).toHaveBeenCalledWith(
        '/asset_software/7/swMeter/bulk/delete',
        expect.objectContaining({ data: { objectIds: agentIds } })
      )
    })
  })
})
