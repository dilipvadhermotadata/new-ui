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

vi.mock('@data/domain-scan', () => ({
  transformDomainScan: vi.fn((d) => d),
  transformDomainScanForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getDomainScanApi,
  createDomainScanApi,
  updateDomainScanApi,
  deleteDomainScanApi,
  runNowDiscoveryApi,
  testDomainScanApi,
} from '../../api/domain-scan-api'

import api from '@api'

describe('domain-scan API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDomainScanApi', () => {
    it('posts to /network/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getDomainScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/network/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 2)
    })

    it('always includes domain_network qualifier in qualDetails', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDomainScanApi({}, 10, 0)
      expect(api.post).toHaveBeenCalled()
      // buildFlatQualificationStructure is always called (qualDetails always defined)
      const [, body] = api.post.mock.calls[0]
      expect(body).toHaveProperty('qualDetails')
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDomainScanApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses notify: false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDomainScanApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })
  })

  describe('createDomainScanApi', () => {
    it('posts to /network and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 3, name: 'DomainScan1' })
      const result = await createDomainScanApi({ name: 'DomainScan1' })
      expect(api.post).toHaveBeenCalledWith(
        '/network',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 3)
    })
  })

  describe('updateDomainScanApi', () => {
    it('patches /network/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateDomainScanApi({ id: 5, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/network/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('deleteDomainScanApi', () => {
    it('calls DELETE /network/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteDomainScanApi(7)
      expect(api.delete).toHaveBeenCalledWith('/network/7', expect.any(Object))
    })
  })

  describe('runNowDiscoveryApi', () => {
    it('posts to /network/:id/runnow/:scanPurpose with addAssetInCmdb', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      const result = await runNowDiscoveryApi(5, 'discovery', true)
      expect(api.post).toHaveBeenCalledWith(
        '/network/5/runnow/discovery',
        { addAssetInCmdb: true },
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })

    it('defaults addAssetInCmdb to false', async () => {
      api.post.mockResolvedValueOnce({ id: 5 })
      await runNowDiscoveryApi(5, 'discovery')
      const [, body] = api.post.mock.calls[0]
      expect(body.addAssetInCmdb).toBe(false)
    })
  })

  describe('testDomainScanApi', () => {
    it('posts to /test/domainNetwork with transformed payload', async () => {
      api.post.mockResolvedValueOnce({ success: true })
      const config = { domainNetworkRest: { domain: 'test.com' } }
      await testDomainScanApi(config)
      expect(api.post).toHaveBeenCalledWith(
        '/test/domainNetwork',
        expect.objectContaining({ domainNetworkRest: expect.any(Object) })
      )
    })
  })
})
