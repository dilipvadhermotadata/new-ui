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
vi.mock('@/data/cloud-network', () => ({
  transformCloudNetwork: vi.fn((d) => ({ ...d, _transformed: true })),
  transformCloudNetworkForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformCloudNetwork } from '@/data/cloud-network'
import {
  getCloudNetworkApi,
  createCloudNetworkApi,
  updateCloudNetworkApi,
  deleteCloudNetworkApi,
  runNowDiscoveryApi,
} from '../cloud-network-api'

describe('cloud-network-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getCloudNetworkApi', () => {
    it('posts to the network search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always sends a qualDetails structure, empty when unfiltered', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({}, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({ name: 'vpc' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'vpc',
        'string',
        'db'
      )
    })

    it('builds a disabled-equals-false qualification for enabled', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({ enabled: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('maps the type filter onto the networkType field', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({ type: 'AWS' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'networkType',
        'equal',
        'AWS',
        'enum',
        'db'
      )
    })

    it('combines all three filters in declaration order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({ name: 'a', enabled: true, type: 'AWS' }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'disabled', 'networkType'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getCloudNetworkApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getCloudNetworkApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 3 })
      expect(transformCloudNetwork).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getCloudNetworkApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getCloudNetworkApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createCloudNetworkApi', () => {
    it('posts the server payload to the network url', async () => {
      api.post.mockResolvedValue({})
      await createCloudNetworkApi('cloud_network', { name: 'vpc-1' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        { name: 'vpc-1', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createCloudNetworkApi('cloud_network', {})).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createCloudNetworkApi('cloud_network', {})).rejects.toThrow('create failed')
    })
  })

  describe('updateCloudNetworkApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateCloudNetworkApi('cloud_network', { id: 4, name: 'vpc' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/4',
        { id: 4, name: 'vpc', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(updateCloudNetworkApi('cloud_network', { id: 4 })).resolves.toEqual({
        id: 4,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateCloudNetworkApi('cloud_network', { id: 4 })).rejects.toThrow(
        'update failed'
      )
    })
  })

  describe('deleteCloudNetworkApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteCloudNetworkApi('cloud_network', 6)
      expect(api.delete).toHaveBeenCalledWith('/network/6', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteCloudNetworkApi('cloud_network', 6)).rejects.toThrow('delete failed')
    })
  })

  describe('runNowDiscoveryApi', () => {
    it('posts to the runnow url built from id and scan purpose', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi('cloud_network', 7, 'discovery')
      expect(api.post).toHaveBeenCalledWith('/network/7/runnow/discovery', expect.any(Object), {
        message: 'started_successfully',
      })
    })

    it('defaults addAssetInCmdb to false', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi('cloud_network', 7, 'discovery')
      expect(api.post.mock.calls[0][1]).toEqual({ addAssetInCmdb: false })
    })

    it('forwards an explicit addAssetInCmdb flag', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi('cloud_network', 7, 'discovery', true)
      expect(api.post.mock.calls[0][1]).toEqual({ addAssetInCmdb: true })
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 7 })
      await expect(runNowDiscoveryApi('cloud_network', 7, 'discovery')).resolves.toEqual({
        id: 7,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('run failed'))
      await expect(runNowDiscoveryApi('cloud_network', 7, 'discovery')).rejects.toThrow(
        'run failed'
      )
    })
  })
})
