import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@constants', () => ({
  default: { ASSET_CONFIGURATION: 'asset_configuration_module' },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/remote-deployment', () => ({
  transformRemoteDeploymentForList: vi.fn((d) => ({ ...d, _deployment: true })),
}))
vi.mock('@data/discovery-agents', () => ({
  transformDiscoveryAgents: vi.fn((d) => ({ ...d, _agent: true })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformRemoteDeploymentForList } from '@data/remote-deployment'
import { transformDiscoveryAgents } from '@data/discovery-agents'
import {
  getAssetConfigurationSupportedDataApi,
  searchAssetConfigurationApi,
  getAssetConfigurationComputersApi,
} from '../asset-configuration-api'

describe('asset-configuration-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetConfigurationSupportedDataApi', () => {
    it('gets the supported data url', async () => {
      api.get.mockResolvedValue({})
      await getAssetConfigurationSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/configuration/supporteddata')
    })

    it('returns the raw response', async () => {
      api.get.mockResolvedValue({ types: ['a'] })
      await expect(getAssetConfigurationSupportedDataApi()).resolves.toEqual({ types: ['a'] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getAssetConfigurationSupportedDataApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('searchAssetConfigurationApi', () => {
    it('posts to the remote deployment search url (no leading slash)', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'remotedeployment/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends an empty body when qualifications are absent', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
    })

    it('passes qualifications straight through when no known filter key is set', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', { somethingElse: 1 }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { somethingElse: 1 } })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a contains qualification for displayName', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', { displayName: 'usb' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'displayName',
        'contains',
        'usb',
        'string',
        'db'
      )
    })

    it('wraps assetConfiguration in an array for the in operator', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi(
        'asset_configuration_module',
        { assetConfiguration: 'USB' },
        10,
        0
      )
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'assetConfiguration',
        'in',
        ['USB'],
        'enum',
        'db'
      )
    })

    it('builds a removed qualification for archived', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', { archived: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'removed',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('combines all three filters in declaration order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi(
        'asset_configuration_module',
        { displayName: 'a', assetConfiguration: 'USB', archived: true },
        10,
        0
      )
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['displayName', 'assetConfiguration', 'removed'])
    })

    it('maps the module name to a configType param', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined, 10, 0)
      expect(api.post.mock.calls[0][2].params.configType).toBe('asset_configuration')
    })

    it('leaves configType undefined for an unmapped module name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('some-other-module', undefined, 10, 0)
      expect(api.post.mock.calls[0][2].params.configType).toBeUndefined()
    })

    it('passes offset and size params', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined, 25, 50)
      expect(api.post.mock.calls[0][2].params).toMatchObject({ offset: 50, size: 25 })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined)
      expect(api.post.mock.calls[0][2].params).toMatchObject({ offset: 0, size: 1000 })
    })

    it('adds sort_by only when a sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi(
        'asset_configuration_module',
        undefined,
        10,
        0,
        'displayName'
      )
      expect(api.post.mock.calls[0][2].params.sort_by).toBe('displayName')
    })

    it('omits sort_by when no sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined, 10, 0)
      expect(api.post.mock.calls[0][2].params).not.toHaveProperty('sort_by')
    })

    it('sends the error notification message key', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchAssetConfigurationApi('asset_configuration_module', undefined, 10, 0)
      expect(api.post.mock.calls[0][2].notification).toEqual({
        error: { message: 'error' },
      })
    })

    it('maps the list through the remote deployment transform', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchAssetConfigurationApi(
        'asset_configuration_module',
        undefined,
        10,
        0
      )
      expect(result).toEqual({ items: [{ id: 1, _deployment: true }], total: 1 })
      expect(transformRemoteDeploymentForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await searchAssetConfigurationApi(
        'asset_configuration_module',
        undefined,
        10,
        0
      )
      expect(result.items).toEqual([])
      expect(transformRemoteDeploymentForList).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(
        searchAssetConfigurationApi('asset_configuration_module', undefined, 10, 0)
      ).rejects.toThrow('search failed')
    })
  })

  describe('getAssetConfigurationComputersApi', () => {
    it('posts to the usb configuration search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/usbconfiguration/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends the qualification under the "qual" key, not "qualDetails"', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({ quals: [{ a: 1 }] }, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toHaveProperty('qual')
      expect(api.post.mock.calls[0][1]).not.toHaveProperty('qualDetails')
    })

    it('leaves qual undefined when there are no quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({ quals: [] }, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qual: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('tolerates an undefined search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi(undefined, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qual: undefined })
    })

    it('appends a removed-equals-true qualification when archived is in the filters', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({ quals: [] }, { archived: false }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'removed',
        'equal',
        true,
        'boolean',
        'db'
      )
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { field: 'removed', op: 'equal', value: true, type: 'boolean', source: 'db' },
      ])
    })

    it('keys off presence of archived, not its value', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({ quals: [] }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    })

    it('appends the archived qualification after the search criteria quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({ quals: [{ a: 1 }] }, { archived: true }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals).toHaveLength(2)
      expect(quals[0]).toEqual({ a: 1 })
      expect(quals[1].field).toBe('removed')
    })

    it('does not mutate the caller quals array', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const quals = [{ a: 1 }]
      await getAssetConfigurationComputersApi({ quals }, { archived: true }, 10, 0)
      expect(quals).toEqual([{ a: 1 }])
    })

    it('merges additional search data into the body', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({}, {}, 10, 0, { includeAgents: true })
      expect(api.post.mock.calls[0][1]).toEqual({ qual: undefined, includeAgents: true })
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({}, {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAssetConfigurationComputersApi({}, {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps the list through the discovery agents transform', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAssetConfigurationComputersApi({}, {}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _agent: true }], total: 1 })
      expect(transformDiscoveryAgents).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getAssetConfigurationComputersApi({}, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getAssetConfigurationComputersApi({}, {}, 10, 0)).rejects.toThrow(
        'search failed'
      )
    })
  })
})
