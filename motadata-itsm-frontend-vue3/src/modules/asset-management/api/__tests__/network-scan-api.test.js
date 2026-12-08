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
vi.mock('@/data/network-scan', () => ({
  transformNetworkScan: vi.fn((d) => ({ ...d, _transformed: true })),
  transformNetworkScanForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformNetworkScan } from '@/data/network-scan'
import {
  getNetworkScanApi,
  createNetworkScanApi,
  updateNetworkScanApi,
  deleteNetworkScanApi,
  runNowDiscoveryApi,
} from '../network-scan-api'

describe('network-scan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getNetworkScanApi', () => {
    it('posts to the network search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always pins the search to the ip_range_network type', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'networkType',
        'equal',
        'ip_range_network',
        'enum',
        'db'
      )
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({ name: 'lan' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'lan',
        'string',
        'db'
      )
    })

    it('builds a disabled-equals-false qualification for enabled', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({ enabled: true }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('combines name, enabled and network type in order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({ name: 'a', enabled: true }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'disabled', 'networkType'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getNetworkScanApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 3 })
      expect(transformNetworkScan).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getNetworkScanApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getNetworkScanApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createNetworkScanApi', () => {
    it('posts the server payload to the shared network url', async () => {
      api.post.mockResolvedValue({})
      await createNetworkScanApi({ name: 'scan' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        { name: 'scan', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createNetworkScanApi({})).resolves.toEqual({ id: 2, _transformed: true })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createNetworkScanApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateNetworkScanApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateNetworkScanApi({ id: 4, name: 'scan' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/4',
        { id: 4, name: 'scan', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(updateNetworkScanApi({ id: 4 })).resolves.toEqual({
        id: 4,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateNetworkScanApi({ id: 4 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteNetworkScanApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteNetworkScanApi(6)
      expect(api.delete).toHaveBeenCalledWith('/network/6', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteNetworkScanApi(6)).rejects.toThrow('delete failed')
    })
  })

  describe('runNowDiscoveryApi', () => {
    it('posts to the runnow url built from id and scan purpose', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', undefined)
      expect(api.post.mock.calls[0][0]).toBe('/network/7/runnow/discovery')
    })

    it('uses the started message key when no poller is given', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', undefined)
      expect(api.post.mock.calls[0][2]).toEqual({ message: 'started_successfully' })
    })

    it('uses the submitted message key when a poller is given', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', 3)
      expect(api.post.mock.calls[0][2]).toEqual({ message: 'submitted_successfully' })
    })

    it('treats a poller id of 0 as no poller', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', 0)
      expect(api.post.mock.calls[0][2]).toEqual({ message: 'started_successfully' })
    })

    it('defaults addAssetInCmdb to false', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', 3)
      expect(api.post.mock.calls[0][1]).toEqual({ addAssetInCmdb: false })
    })

    it('forwards an explicit addAssetInCmdb flag', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', 3, true)
      expect(api.post.mock.calls[0][1]).toEqual({ addAssetInCmdb: true })
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 7 })
      await expect(runNowDiscoveryApi(7, 'discovery', 3)).resolves.toEqual({
        id: 7,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('run failed'))
      await expect(runNowDiscoveryApi(7, 'discovery', 3)).rejects.toThrow('run failed')
    })
  })
})
