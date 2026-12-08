import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ nameQuery: name })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@/data/software-license-type', () => ({
  transformSoftwareLicenseType: vi.fn((d) => ({ ...d, _transformed: true })),
}))

import api from '@api'
import { buildNameFilterQuery, buildFlatQualificationStructure } from '@/data/qualification'
import { transformSoftwareLicenseType } from '@/data/software-license-type'
import { getSoftwareLicenseTypesApi, getSoftwareLicenseTypeApi } from '../software-license-type-api'

describe('software-license-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSoftwareLicenseTypesApi', () => {
    it('posts to the software licence type search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwarelicencetype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends an empty qualification when no name filters are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a name qualification when name is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({ name: 'perpetual' }, 10, 0)
      expect(buildNameFilterQuery).toHaveBeenCalledWith('perpetual')
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ nameQuery: 'perpetual' }])
      expect(api.post.mock.calls[0][1]).toEqual({
        qualDetails: { flat: [{ nameQuery: 'perpetual' }] },
      })
    })

    it('builds a qualification from selectedName alone', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({ selectedName: 'subscription' }, 10, 0)
      expect(buildNameFilterQuery).toHaveBeenCalledWith('subscription')
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ nameQuery: 'subscription' }])
    })

    it('includes both filters when name and selectedName are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({ name: 'a', selectedName: 'b' }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { nameQuery: 'a' },
        { nameQuery: 'b' },
      ])
    })

    it('passes size and offset params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { size: 25, offset: 50 },
        notify: false,
      })
    })

    it('defaults size to 1000 and offset to 0', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareLicenseTypesApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ size: 1000, offset: 0 })
    })

    it('sorts the list by objOrder before transforming', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 'c', objOrder: 3 },
          { id: 'a', objOrder: 1 },
          { id: 'b', objOrder: 2 },
        ],
        totalCount: 3,
      })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(result.items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
    })

    it('transforms every item', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1, objOrder: 1 }],
        totalCount: 1,
      })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(result.items).toEqual([{ id: 1, objOrder: 1, _transformed: true }])
      expect(transformSoftwareLicenseType).toHaveBeenCalledWith({ id: 1, objOrder: 1 }, 0, [
        { id: 1, objOrder: 1 },
      ])
    })

    it('returns the total from totalCount', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 17 })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(result.total).toBe(17)
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSoftwareLicenseTypesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSoftwareLicenseTypesApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('getSoftwareLicenseTypeApi', () => {
    it('gets a single licence type by id', async () => {
      api.get.mockResolvedValue({ id: 5 })
      await getSoftwareLicenseTypeApi(5)
      expect(api.get).toHaveBeenCalledWith('/asset/softwarelicencetype/5')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 5, name: 'perpetual' })
      await expect(getSoftwareLicenseTypeApi(5)).resolves.toEqual({
        id: 5,
        name: 'perpetual',
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('not found'))
      await expect(getSoftwareLicenseTypeApi(99)).rejects.toThrow('not found')
    })
  })
})
