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

vi.mock('@data/sccm-scan', () => ({
  transformSccmScan: vi.fn((d) => d),
  transformSccmScanForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getSccmScanApi,
  createSccmScanApi,
  updateSccmScanApi,
  deleteSccmScanApi,
  runNowDiscoveryApi,
  testSccmScanApi,
} from '../../api/sccm-scan-api'

import api from '@api'

describe('sccm-scan API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSccmScanApi', () => {
    it('posts to /network/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getSccmScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 2)
    })

    it('always includes qualDetails (with sccm_network type)', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails')
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses notify: false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSccmScanApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })

    it('maps objectList items through transformSccmScan', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getSccmScanApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
    })
  })

  describe('createSccmScanApi', () => {
    it('posts to /network and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 3, name: 'SCCM1' })
      const result = await createSccmScanApi({ name: 'SCCM1' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 3)
    })
  })

  describe('updateSccmScanApi', () => {
    it('patches /network/:id and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateSccmScanApi({ id: 5, name: 'Updated SCCM' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('deleteSccmScanApi', () => {
    it('calls DELETE /network/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSccmScanApi(7)
      expect(api.delete).toHaveBeenCalledWith('/network/7', expect.any(Object))
    })
  })

  describe('runNowDiscoveryApi', () => {
    it('posts to /network/:id/runnow/:scanPurpose with addAssetInCmdb', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      const result = await runNowDiscoveryApi(5, 'sccm_discovery', false)
      expect(api.post).toHaveBeenCalledWith(
        '/network/5/runnow/sccm_discovery',
        { addAssetInCmdb: false },
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })

    it('defaults addAssetInCmdb to false', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      await runNowDiscoveryApi(5, 'sccm_discovery')
      const [, body] = api.post.mock.calls[0]
      expect(body.addAssetInCmdb).toBe(false)
    })
  })

  describe('testSccmScanApi', () => {
    it('posts to /test/sccmNetwork with sccmNetworkRest payload', async () => {
      api.post.mockResolvedValueOnce({ success: true })
      const config = { SCCMNetworkRest: { server: 'sccm.example.com' } }
      await testSccmScanApi(config)
      expect(api.post).toHaveBeenCalledWith(
        '/test/sccmNetwork',
        expect.objectContaining({ sccmNetworkRest: expect.any(Object) })
      )
    })
  })
})
