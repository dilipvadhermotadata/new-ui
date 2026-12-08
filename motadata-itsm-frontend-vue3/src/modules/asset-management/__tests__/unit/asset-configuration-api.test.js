import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@data/remote-deployment', () => ({
  transformRemoteDeploymentForList: vi.fn((d) => ({ ...d, rdTransformed: true })),
}))

vi.mock('@data/discovery-agents', () => ({
  transformDiscoveryAgents: vi.fn((d) => ({ ...d, agentTransformed: true })),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET_CONFIGURATION: 'asset_configuration',
  },
}))

// asset-configuration-api.js imports from '@api' (not '@/api')
import api from '@api'
import {
  getAssetConfigurationSupportedDataApi,
  searchAssetConfigurationApi,
  getAssetConfigurationComputersApi,
} from '../../api/asset-configuration-api'

describe('asset-configuration-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetConfigurationSupportedDataApi', () => {
    it('gets /asset/configuration/supporteddata', async () => {
      api.get.mockResolvedValueOnce({ data: [] })
      await getAssetConfigurationSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/configuration/supporteddata')
    })

    it('returns raw response', async () => {
      api.get.mockResolvedValueOnce({ types: ['usb', 'network'] })
      const result = await getAssetConfigurationSupportedDataApi()
      expect(result).toEqual({ types: ['usb', 'network'] })
    })
  })

  describe('searchAssetConfigurationApi', () => {
    it('posts to remotedeployment/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchAssetConfigurationApi('asset_configuration', null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'remotedeployment/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('maps items through transformRemoteDeploymentForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await searchAssetConfigurationApi('asset_configuration', null, 10, 0)
      result.items.forEach((item) => expect(item.rdTransformed).toBe(true))
    })

    it('includes configType param from moduleName lookup', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration', null, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[2].params).toHaveProperty('configType', 'asset_configuration')
    })

    it('includes sort_by param when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration', null, 10, 0, 'displayName:asc')
      expect(api.post).toHaveBeenCalledWith(
        'remotedeployment/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'displayName:asc' }),
        })
      )
    })

    it('uses defaults when limit/offset not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration', null)
      expect(api.post).toHaveBeenCalledWith(
        'remotedeployment/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('builds qualDetails when qualifications has displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration', { displayName: 'USB' }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('qualDetails')
    })

    it('returns empty items array when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchAssetConfigurationApi('asset_configuration', null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getAssetConfigurationComputersApi', () => {
    it('posts to /computer/usbconfiguration/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetConfigurationComputersApi(null, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/usbconfiguration/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('maps items through transformDiscoveryAgents', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetConfigurationComputersApi(null, {}, 10, 0)
      result.items.forEach((item) => expect(item.agentTransformed).toBe(true))
    })

    it('adds deletedQuery when archived is in filters', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi(null, { archived: true }, 10, 0)
      const callArgs = api.post.mock.calls[0]
      // qual should be built since archived adds a qual
      expect(callArgs[1]).toHaveProperty('qual')
    })

    it('does not include qual when no searchCriteria and no archived filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi(null, {}, 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qual).toBeUndefined()
    })

    it('uses defaults for limit/offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi(null, {})
      expect(api.post).toHaveBeenCalledWith(
        '/computer/usbconfiguration/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('passes additionalSearchData into the request body', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi(null, {}, 10, 0, { extraField: 'value' })
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1]).toHaveProperty('extraField', 'value')
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getAssetConfigurationComputersApi(null, {}, 10, 0)
      expect(result.items).toEqual([])
    })
  })
})
