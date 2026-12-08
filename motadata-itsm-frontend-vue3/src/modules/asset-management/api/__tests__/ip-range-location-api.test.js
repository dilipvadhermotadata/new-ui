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
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

import api from '@api'
import { buildFlatQualificationStructure } from '@/data/qualification'
import {
  transformIpRangeLocation,
  getApi,
  createApi,
  updateApi,
  deleteApi,
} from '../ip-range-location-api'

describe('ip-range-location-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformIpRangeLocation', () => {
    it('picks only the four known fields', () => {
      expect(
        transformIpRangeLocation({
          id: 1,
          fromIp: '10.0.0.1',
          toIp: '10.0.0.255',
          locationId: 4,
          extraneous: 'drop-me',
        })
      ).toEqual({ id: 1, fromIp: '10.0.0.1', toIp: '10.0.0.255', locationId: 4 })
    })

    it('yields undefined members for an empty input', () => {
      expect(transformIpRangeLocation({})).toEqual({
        id: undefined,
        fromIp: undefined,
        toIp: undefined,
        locationId: undefined,
      })
    })
  })

  describe('getApi', () => {
    it('posts to the ip range location search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/iprangelocation/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when there are no quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi({ quals: [] }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('tolerates an undefined search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi(undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
    })

    it('builds a flat qualification when quals are present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi({ quals: [{ a: 1 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ a: 1 }])
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({ flat: [{ a: 1 }] })
    })

    it('does not mutate the caller quals array', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const quals = [{ a: 1 }]
      await getApi({ quals }, 10, 0)
      expect(buildFlatQualificationStructure.mock.calls[0][0]).not.toBe(quals)
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('transforms the returned list and reports the total', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1, fromIp: 'a', toIp: 'b', locationId: 2, junk: 1 }],
        totalCount: 1,
      })
      await expect(getApi({}, 10, 0)).resolves.toEqual({
        items: [{ id: 1, fromIp: 'a', toIp: 'b', locationId: 2 }],
        total: 1,
      })
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      await expect(getApi({}, 10, 0)).resolves.toEqual({ items: [], total: 0 })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createApi', () => {
    it('posts the transformed payload with the created message key', async () => {
      api.post.mockResolvedValue({})
      await createApi({ id: 1, fromIp: 'a', toIp: 'b', locationId: 2, junk: 'x' })
      expect(api.post).toHaveBeenCalledWith(
        '/iprangelocation',
        { id: 1, fromIp: 'a', toIp: 'b', locationId: 2 },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 5, fromIp: 'a', toIp: 'b', locationId: 3, junk: 1 })
      await expect(createApi({})).resolves.toEqual({
        id: 5,
        fromIp: 'a',
        toIp: 'b',
        locationId: 3,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateApi', () => {
    it('patches by id with the transformed payload and updated message key', async () => {
      api.patch.mockResolvedValue({})
      await updateApi({ id: 6, fromIp: 'a', toIp: 'b', locationId: 2 })
      expect(api.patch).toHaveBeenCalledWith(
        '/iprangelocation/6',
        { id: 6, fromIp: 'a', toIp: 'b', locationId: 2 },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 6, fromIp: 'a', toIp: 'b', locationId: 2, junk: 1 })
      await expect(updateApi({ id: 6 })).resolves.toEqual({
        id: 6,
        fromIp: 'a',
        toIp: 'b',
        locationId: 2,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateApi({ id: 6 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteApi(9)
      expect(api.delete).toHaveBeenCalledWith('/iprangelocation/9', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteApi(9)).rejects.toThrow('delete failed')
    })
  })
})
