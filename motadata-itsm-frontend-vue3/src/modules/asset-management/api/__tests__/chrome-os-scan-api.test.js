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
vi.mock('@/data/chrome-os-scan', () => ({
  tansformChromeOsScan: vi.fn((d) => ({ ...d, _transformed: true })),
  transformChromeOsScanForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { tansformChromeOsScan } from '@/data/chrome-os-scan'
import {
  createChromeOsScanApi,
  getChromeOsScanApi,
  updateChromeOsScanApi,
  runNowDiscoveryApi,
  deleteChromeOsScanApi,
} from '../chrome-os-scan-api'

describe('chrome-os-scan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getChromeOsScanApi', () => {
    it('posts to the network search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always pins the search to the chrome_os_network type', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'networkType',
        'equal',
        'chrome_os_network',
        'enum',
        'db'
      )
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({
        flat: [
          {
            field: 'networkType',
            op: 'equal',
            value: 'chrome_os_network',
            type: 'enum',
            source: 'db',
          },
        ],
      })
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({ name: 'lab' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'lab',
        'string',
        'db'
      )
    })

    it('puts the network type qualification after the name filter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({ name: 'lab' }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'networkType'])
    })

    it('ignores an enabled filter, unlike the other scan apis', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({ enabled: true }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['networkType'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getChromeOsScanApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getChromeOsScanApi({}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 3 })
      expect(tansformChromeOsScan).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getChromeOsScanApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getChromeOsScanApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createChromeOsScanApi', () => {
    it('posts the server payload to the shared network url', async () => {
      api.post.mockResolvedValue({})
      await createChromeOsScanApi({ name: 'lab-scan' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        { name: 'lab-scan', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createChromeOsScanApi({})).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createChromeOsScanApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateChromeOsScanApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateChromeOsScanApi({ id: 4, name: 'lab' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/4',
        { id: 4, name: 'lab', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(updateChromeOsScanApi({ id: 4 })).resolves.toEqual({
        id: 4,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateChromeOsScanApi({ id: 4 })).rejects.toThrow('update failed')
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

  describe('deleteChromeOsScanApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteChromeOsScanApi(6)
      expect(api.delete).toHaveBeenCalledWith('/network/6', {
        message: 'deleted_successfully',
      })
    })

    it('does not transform the response', async () => {
      api.delete.mockResolvedValue({ ok: true })
      await expect(deleteChromeOsScanApi(6)).resolves.toEqual({ ok: true })
      expect(tansformChromeOsScan).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteChromeOsScanApi(6)).rejects.toThrow('delete failed')
    })
  })
})
