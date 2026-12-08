import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@/data/credentials', () => ({
  transformCredentials: vi.fn((d) => ({ ...d, _transformed: true })),
  transformCredentialsForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformCredentials, transformCredentialsForServer } from '@/data/credentials'
import {
  getCredentialsApi,
  createCredentialsApi,
  updateCredentialsApi,
  deleteCredentialsApi,
  getSupportedDataCloudCredentialsApi,
  testCredentialsApi,
} from '../credentials-api'

describe('credentials-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getCredentialsApi', () => {
    it('posts to the credential search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/credential/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when no filter is active', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ name: 'ssh' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'ssh',
        'string',
        'db'
      )
    })

    it('builds a disabled-equals-false qualification for enabled', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ enabled: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('builds an equal qualification for discoveryType', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ discoveryType: 'SSH' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'discoveryType',
        'equal',
        'SSH',
        'enum',
        'db'
      )
    })

    it('builds a not_in qualification for omittedTypes', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ omittedTypes: ['SNMP', 'WMI'] }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'discoveryType',
        'not_in',
        ['SNMP', 'WMI'],
        'enum',
        'db'
      )
    })

    it('still builds an empty qualification when omittedTypes is an empty array', async () => {
      // an empty array is truthy, so it passes the outer guard, but the inner
      // length check drops it -- leaving a qualDetails structure with no quals
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({ omittedTypes: [] }, 10, 0)
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('combines all four filters in declaration order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi(
        { name: 'a', enabled: true, discoveryType: 'SSH', omittedTypes: ['WMI'] },
        10,
        0
      )
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => `${q.field}:${q.op}`)).toEqual([
        'name:contains',
        'disabled:equal',
        'discoveryType:equal',
        'discoveryType:not_in',
      ])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCredentialsApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getCredentialsApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 2 })
      expect(transformCredentials).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getCredentialsApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getCredentialsApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createCredentialsApi', () => {
    it('posts the server payload with the created message key', async () => {
      api.post.mockResolvedValue({})
      await createCredentialsApi({ name: 'ssh-root' })
      expect(api.post).toHaveBeenCalledWith(
        '/credential',
        { name: 'ssh-root', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createCredentialsApi({})).resolves.toEqual({ id: 3, _transformed: true })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createCredentialsApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateCredentialsApi', () => {
    it('patches by id with the server payload and updated message key', async () => {
      api.patch.mockResolvedValue({})
      await updateCredentialsApi({ id: 5, name: 'ssh' })
      expect(api.patch).toHaveBeenCalledWith(
        '/credential/5',
        { id: 5, name: 'ssh', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateCredentialsApi({ id: 5 })).resolves.toEqual({
        id: 5,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateCredentialsApi({ id: 5 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteCredentialsApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteCredentialsApi(8)
      expect(api.delete).toHaveBeenCalledWith('/credential/8', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteCredentialsApi(8)).rejects.toThrow('delete failed')
    })
  })

  describe('getSupportedDataCloudCredentialsApi', () => {
    it('gets the supported data url', async () => {
      api.get.mockResolvedValue({})
      await getSupportedDataCloudCredentialsApi()
      expect(api.get).toHaveBeenCalledWith('/credential/supportedData')
    })

    it('returns the raw response without transforming it', async () => {
      api.get.mockResolvedValue({ types: ['AWS'] })
      await expect(getSupportedDataCloudCredentialsApi()).resolves.toEqual({ types: ['AWS'] })
      expect(transformCredentials).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getSupportedDataCloudCredentialsApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('testCredentialsApi', () => {
    it('posts the transformed credential with ip and poller to the test url', async () => {
      api.post.mockResolvedValue({})
      await testCredentialsApi({
        credentialRest: { user: 'root' },
        ipAddress: '10.0.0.1',
        pollerId: 2,
      })
      expect(transformCredentialsForServer).toHaveBeenCalledWith({ user: 'root' })
      expect(api.post).toHaveBeenCalledWith('/credential/test', {
        credentialRest: { user: 'root', _server: true },
        ipAddress: '10.0.0.1',
        pollerId: 2,
      })
    })

    it('sends no third options argument', async () => {
      api.post.mockResolvedValue({})
      await testCredentialsApi({ credentialRest: {}, ipAddress: 'a', pollerId: 1 })
      expect(api.post.mock.calls[0]).toHaveLength(2)
    })

    it('returns the raw response', async () => {
      api.post.mockResolvedValue({ success: true })
      await expect(
        testCredentialsApi({ credentialRest: {}, ipAddress: 'a', pollerId: 1 })
      ).resolves.toEqual({ success: true })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('test failed'))
      await expect(
        testCredentialsApi({ credentialRest: {}, ipAddress: 'a', pollerId: 1 })
      ).rejects.toThrow('test failed')
    })
  })
})
