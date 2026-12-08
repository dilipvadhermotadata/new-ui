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

vi.mock('@/data/network-scan', () => ({
  transformNetworkScan: vi.fn((d) => ({ ...d, transformed: true })),
  transformNetworkScanForServer: vi.fn((d) => ({ ...d, server: true })),
}))

// network-scan-api.js uses 'import api from @/api' → use @api mock
import api from '@api'
import {
  getNetworkScanApi,
  createNetworkScanApi,
  updateNetworkScanApi,
  deleteNetworkScanApi,
  runNowDiscoveryApi,
} from '../../api/network-scan-api'

describe('network-scan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getNetworkScanApi', () => {
    it('posts to /network/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getNetworkScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('returns items mapped through transformNetworkScan', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getNetworkScanApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      result.items.forEach((item) => expect(item.transformed).toBe(true))
    })

    it('defaults offset to 0 and size to 1000 when not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getNetworkScanApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getNetworkScanApi({}, 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('createNetworkScanApi', () => {
    it('posts to /network', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createNetworkScanApi({ name: 'Test' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createNetworkScanApi({ name: 'Test' })
      expect(result.transformed).toBe(true)
    })
  })

  describe('updateNetworkScanApi', () => {
    it('patches to /network/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updateNetworkScanApi({ id: 5, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/5',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateNetworkScanApi({ id: 5 })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteNetworkScanApi', () => {
    it('deletes to /network/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteNetworkScanApi(7)
      expect(api.delete).toHaveBeenCalledWith('/network/7', expect.any(Object))
    })
  })

  describe('runNowDiscoveryApi', () => {
    it('posts to /network/:id/runnow/:scanPurpose', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await runNowDiscoveryApi(3, 'full', null)
      expect(api.post).toHaveBeenCalledWith(
        '/network/3/runnow/full',
        expect.objectContaining({ addAssetInCmdb: false }),
        expect.any(Object)
      )
    })

    it('passes addAssetInCmdb=true when provided', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await runNowDiscoveryApi(3, 'full', null, true)
      expect(api.post).toHaveBeenCalledWith(
        '/network/3/runnow/full',
        expect.objectContaining({ addAssetInCmdb: true }),
        expect.any(Object)
      )
    })

    it('returns transformed result', async () => {
      api.post.mockResolvedValueOnce({ id: 3 })
      const result = await runNowDiscoveryApi(3, 'full', null)
      expect(result.transformed).toBe(true)
    })
  })
})
