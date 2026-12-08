import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

import { getProductTypeApi } from '../api.js'

describe('getProductTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /producttype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/producttype/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('does not include archived param when archived is false (default)', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('includes archived: true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('uses default offset 0 when offset is not provided', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params.offset).toBe(0)
  })

  it('uses provided offset when given', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi(false, 20)
    const config = Api.post.mock.calls[0][2]
    expect(config.params.offset).toBe(20)
  })

  it('uses default size 1000 when limit is undefined', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params.size).toBe(1000)
  })

  it('uses provided limit when given', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi(false, 0, 50)
    const config = Api.post.mock.calls[0][2]
    expect(config.params.size).toBe(50)
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProductTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('maps objectList items to the expected shape', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 8, name: 'Hardware', removed: false },
      ],
    })
    const result = await getProductTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      key: 8,
      text: 'Hardware',
      archived: false,
    })
  })

  it('maps multiple items preserving order', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Hardware', removed: false },
        { id: 2, name: 'Software', removed: true },
      ],
    })
    const result = await getProductTypeApi()
    expect(result).toHaveLength(2)
    expect(result[0].key).toBe(1)
    expect(result[1].archived).toBe(true)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getProductTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await getProductTypeApi()
    expect(result).toEqual([])
  })
})
