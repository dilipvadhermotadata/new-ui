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
vi.mock('@/data/sccm-scan', () => ({
  transformSccmScan: vi.fn((d) => ({ ...d, _transformed: true })),
  transformSccmScanForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformSccmScan, transformSccmScanForServer } from '@/data/sccm-scan'
import {
  getSccmScanApi,
  createSccmScanApi,
  updateSccmScanApi,
  deleteSccmScanApi,
  runNowDiscoveryApi,
  testSccmScanApi,
} from '../sccm-scan-api'

describe('sccm-scan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSccmScanApi', () => {
    it('posts to the network search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always pins the search to the sccm_network network type', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'networkType',
        'equal',
        'sccm_network',
        'enum',
        'db'
      )
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({
        flat: [
          {
            field: 'networkType',
            op: 'equal',
            value: 'sccm_network',
            type: 'enum',
            source: 'db',
          },
        ],
      })
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({ name: 'prod' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'prod',
        'string',
        'db'
      )
    })

    it('builds a disabled-equals-false qualification for enabled', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({ enabled: true }, 10, 0)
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
      await getSccmScanApi({ name: 'a', enabled: true }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'disabled', 'networkType'])
    })

    it('puts the network type qualification last', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({ name: 'prod' }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals[quals.length - 1].field).toBe('networkType')
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getSccmScanApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 3 })
      expect(transformSccmScan).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSccmScanApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSccmScanApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createSccmScanApi', () => {
    it('posts the server payload to the shared network url', async () => {
      api.post.mockResolvedValue({})
      await createSccmScanApi({ name: 'scan-1' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        { name: 'scan-1', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createSccmScanApi({})).resolves.toEqual({ id: 2, _transformed: true })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createSccmScanApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateSccmScanApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateSccmScanApi({ id: 4, name: 'scan' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/4',
        { id: 4, name: 'scan', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(updateSccmScanApi({ id: 4 })).resolves.toEqual({ id: 4, _transformed: true })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateSccmScanApi({ id: 4 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteSccmScanApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteSccmScanApi(6)
      expect(api.delete).toHaveBeenCalledWith('/network/6', {
        message: 'deleted_successfully',
      })
    })

    it('does not transform the response', async () => {
      api.delete.mockResolvedValue({ ok: true })
      await expect(deleteSccmScanApi(6)).resolves.toEqual({ ok: true })
      expect(transformSccmScan).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteSccmScanApi(6)).rejects.toThrow('delete failed')
    })
  })

  describe('runNowDiscoveryApi', () => {
    it('posts to the runnow url built from id and scan purpose', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery')
      expect(api.post).toHaveBeenCalledWith('/network/7/runnow/discovery', expect.any(Object), {
        message: 'started_successfully',
      })
    })

    it('defaults addAssetInCmdb to false', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery')
      expect(api.post.mock.calls[0][1]).toEqual({ addAssetInCmdb: false })
    })

    it('forwards an explicit addAssetInCmdb flag', async () => {
      api.post.mockResolvedValue({})
      await runNowDiscoveryApi(7, 'discovery', true)
      expect(api.post.mock.calls[0][1]).toEqual({ addAssetInCmdb: true })
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 7 })
      await expect(runNowDiscoveryApi(7, 'discovery')).resolves.toEqual({
        id: 7,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('run failed'))
      await expect(runNowDiscoveryApi(7, 'discovery')).rejects.toThrow('run failed')
    })
  })

  describe('testSccmScanApi', () => {
    it('posts the transformed rest config to the test url', async () => {
      api.post.mockResolvedValue({})
      await testSccmScanApi({ SCCMNetworkRest: { host: 'h' } })
      expect(transformSccmScanForServer).toHaveBeenCalledWith({ host: 'h' })
      expect(api.post).toHaveBeenCalledWith('/test/sccmNetwork', {
        sccmNetworkRest: { host: 'h', _server: true },
      })
    })

    it('sends no third options argument', async () => {
      api.post.mockResolvedValue({})
      await testSccmScanApi({ SCCMNetworkRest: {} })
      expect(api.post.mock.calls[0]).toHaveLength(2)
    })

    it('returns the raw response without transforming it', async () => {
      api.post.mockResolvedValue({ success: true })
      await expect(testSccmScanApi({ SCCMNetworkRest: {} })).resolves.toEqual({ success: true })
      expect(transformSccmScan).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('test failed'))
      await expect(testSccmScanApi({ SCCMNetworkRest: {} })).rejects.toThrow('test failed')
    })
  })
})
