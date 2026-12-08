import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ nameQuery: name })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@data/software-type', () => ({
  transformSoftwareType: vi.fn((d) => ({ ...d, _transformed: true })),
  transformSoftwareTypeForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import { buildNameFilterQuery, buildFlatQualificationStructure } from '@data/qualification'
import { transformSoftwareType, transformSoftwareTypeForServer } from '@data/software-type'
import {
  getSoftwareTypesApi,
  createSoftwareTypeApi,
  removeSoftwareTypeApi,
  updateSoftwareTypeApi,
} from '../software-type-api'

describe('software-type-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSoftwareTypesApi', () => {
    it('posts to the software type search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwaretype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends an empty qualification when no name filters are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a name qualification when name is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({ name: 'os' }, 10, 0)
      expect(buildNameFilterQuery).toHaveBeenCalledWith('os')
      expect(api.post.mock.calls[0][1]).toEqual({
        qualDetails: { flat: [{ nameQuery: 'os' }] },
      })
    })

    it('builds a qualification from selectedName alone', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({ selectedName: 'driver' }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ nameQuery: 'driver' }])
    })

    it('includes both filters when name and selectedName are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({ name: 'a', selectedName: 'b' }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([
        { nameQuery: 'a' },
        { nameQuery: 'b' },
      ])
    })

    it('passes size and offset params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { size: 25, offset: 50 },
        notify: false,
      })
    })

    it('defaults size to 1000 and offset to 0', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ size: 1000, offset: 0 })
    })

    it('merges extra params into the params object', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({}, 10, 0, { includeDisabled: true })
      expect(api.post.mock.calls[0][2].params).toEqual({
        size: 10,
        offset: 0,
        includeDisabled: true,
      })
    })

    it('lets extra params override size and offset', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSoftwareTypesApi({}, 10, 0, { size: 99 })
      expect(api.post.mock.calls[0][2].params.size).toBe(99)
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
      const result = await getSoftwareTypesApi({}, 10, 0)
      expect(result.items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
    })

    it('transforms every item and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1, objOrder: 1 }], totalCount: 5 })
      const result = await getSoftwareTypesApi({}, 10, 0)
      expect(result).toEqual({
        items: [{ id: 1, objOrder: 1, _transformed: true }],
        total: 5,
      })
      expect(transformSoftwareType).toHaveBeenCalledWith({ id: 1, objOrder: 1 }, 0, [
        { id: 1, objOrder: 1 },
      ])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSoftwareTypesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSoftwareTypesApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createSoftwareTypeApi', () => {
    it('posts the server payload with the added message key', async () => {
      api.post.mockResolvedValue({})
      await createSoftwareTypeApi({ name: 'utility' })
      expect(transformSoftwareTypeForServer).toHaveBeenCalledWith({ name: 'utility' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwaretype',
        { name: 'utility', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createSoftwareTypeApi({})).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createSoftwareTypeApi({})).rejects.toThrow('create failed')
    })
  })

  describe('removeSoftwareTypeApi', () => {
    it('deletes by id with the removed message key', async () => {
      api.delete.mockResolvedValue({})
      await removeSoftwareTypeApi({ id: 8 })
      expect(api.delete).toHaveBeenCalledWith('/asset/softwaretype/8', {
        message: 'removed_successfully',
      })
    })

    it('resolves with the raw api response and does not transform', async () => {
      api.delete.mockResolvedValue({ ok: true })
      await expect(removeSoftwareTypeApi({ id: 8 })).resolves.toEqual({ ok: true })
      expect(transformSoftwareType).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('remove failed'))
      await expect(removeSoftwareTypeApi({ id: 8 })).rejects.toThrow('remove failed')
    })
  })

  describe('updateSoftwareTypeApi', () => {
    it('patches by id with the server payload and updated message key', async () => {
      api.patch.mockResolvedValue({})
      await updateSoftwareTypeApi({ id: 3, name: 'driver' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwaretype/3',
        { id: 3, name: 'driver', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 3 })
      await expect(updateSoftwareTypeApi({ id: 3 })).resolves.toEqual({
        id: 3,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateSoftwareTypeApi({ id: 3 })).rejects.toThrow('update failed')
    })
  })
})
