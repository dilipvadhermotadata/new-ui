import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((asset) => ({ ...asset, _list: true })),
}))

import api from '@api'
import { transformAssetForList } from '@data/asset'
import { getMandatoryAssetsApi } from '../mandatory-software-api'

describe('mandatory-software-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getMandatoryAssetsApi', () => {
    it('builds the url from the module name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/software/mandatory',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes qualDetails when qualifications are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', { some: 'qual' }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { some: 'qual' } })
    })

    it('omits qualDetails when qualifications are absent', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
    })

    it('passes offset and size params', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, 25, 50)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 50, size: 25 })
    })

    it('defaults offset to 0 when not supplied', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, 25, undefined)
      expect(api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, undefined, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('keeps an explicit limit of 0 rather than defaulting it', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, 0, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(0)
    })

    it('sends the error notification message key', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('software', undefined, 10, 0)
      expect(api.post.mock.calls[0][2].notification).toEqual({
        error: { message: 'error' },
      })
    })

    it('maps the object list through transformAssetForList', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getMandatoryAssetsApi('software', undefined, 10, 0)
      expect(result.items).toEqual([
        { id: 1, _list: true },
        { id: 2, _list: true },
      ])
      expect(transformAssetForList).toHaveBeenCalledTimes(2)
      expect(transformAssetForList).toHaveBeenNthCalledWith(1, { id: 1 }, 0, [{ id: 1 }, { id: 2 }])
    })

    it('returns the total from totalCount', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 42 })
      const result = await getMandatoryAssetsApi('software', undefined, 10, 0)
      expect(result.total).toBe(42)
    })

    it('returns an empty item list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getMandatoryAssetsApi('software', undefined, 10, 0)
      expect(result.items).toEqual([])
      expect(transformAssetForList).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('server error'))
      await expect(getMandatoryAssetsApi('software', undefined, 10, 0)).rejects.toThrow(
        'server error'
      )
    })
  })
})
