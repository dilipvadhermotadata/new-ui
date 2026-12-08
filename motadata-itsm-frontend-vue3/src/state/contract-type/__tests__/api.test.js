import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

import { getContractTypeApi } from '../api.js'

describe('Contract Type API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getContractTypeApi', () => {
    it('calls POST to /contracttype/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypeApi()
      expect(Api.post).toHaveBeenCalledWith(
        '/contracttype/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('calls with notify false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypeApi()
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('uses default params offset 0 and size 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypeApi()
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 1000 }),
        })
      )
    })

    it('includes archived param when archived is true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypeApi(true)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('does not include archived param when not provided (default false)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypeApi()
      const callParams = Api.post.mock.calls[0][2].params
      expect(callParams).not.toHaveProperty('archived')
    })

    it('transforms each contract type to have key, text, and archived fields', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, name: 'AMC', removed: false },
          { id: 2, name: 'Lease', removed: true },
        ],
      })
      const result = await getContractTypeApi()
      expect(result[0]).toEqual({ key: 1, text: 'AMC', archived: false })
      expect(result[1]).toEqual({ key: 2, text: 'Lease', archived: true })
    })

    it('maps archived from removed property', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 3, name: 'Support', removed: true }],
      })
      const result = await getContractTypeApi()
      expect(result[0].archived).toBe(true)
    })

    it('returns empty array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getContractTypeApi()
      expect(result).toEqual([])
    })

    it('returns empty array when objectList is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      const result = await getContractTypeApi()
      expect(result).toEqual([])
    })
  })
})
