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

import Api from '@api'
import {
  getApi,
  createApi,
  updateApi,
  deleteApi,
  transformIpRangeLocation,
} from '../../api/ip-range-location-api'

import api from '@api'

describe('ip-range-location API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformIpRangeLocation', () => {
    it('extracts id, fromIp, toIp, locationId fields', () => {
      const raw = { id: 1, fromIp: '10.0.0.1', toIp: '10.0.0.255', locationId: 5, extra: 'foo' }
      const result = transformIpRangeLocation(raw)
      expect(result).toEqual({ id: 1, fromIp: '10.0.0.1', toIp: '10.0.0.255', locationId: 5 })
      expect(result).not.toHaveProperty('extra')
    })
  })

  describe('getApi', () => {
    it('posts to /iprangelocation/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1, fromIp: '10.0.0.1', toIp: '10.0.0.255', locationId: 3 }], totalCount: 1 })
      const result = await getApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/iprangelocation/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('omits qualDetails when no quals provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('uses notify: false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })
  })

  describe('createApi', () => {
    it('posts to /iprangelocation and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 2, fromIp: '192.168.1.1', toIp: '192.168.1.100', locationId: 4 })
      const result = await createApi({ id: 2, fromIp: '192.168.1.1', toIp: '192.168.1.100', locationId: 4 })
      expect(api.post).toHaveBeenCalledWith(
        '/iprangelocation',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 2)
    })
  })

  describe('updateApi', () => {
    it('patches /iprangelocation/:id and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, fromIp: '10.0.0.1', toIp: '10.0.0.50', locationId: 2 })
      const result = await updateApi({ id: 5, fromIp: '10.0.0.1', toIp: '10.0.0.50', locationId: 2 })
      expect(api.patch).toHaveBeenCalledWith(
        '/iprangelocation/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('deleteApi', () => {
    it('calls DELETE /iprangelocation/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApi(7)
      expect(api.delete).toHaveBeenCalledWith('/iprangelocation/7', expect.any(Object))
    })

    it('includes message option', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApi(7)
      const [, options] = api.delete.mock.calls[0]
      expect(options).toHaveProperty('message')
    })
  })
})
