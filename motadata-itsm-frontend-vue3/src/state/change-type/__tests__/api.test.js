import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
import Api from '@api'

import { getChangeTypeApi } from '../api.js'

describe('getChangeTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /change/changetype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getChangeTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/change/changetype/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('does not include archived param when archived is false (default)', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getChangeTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('includes archived: true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getChangeTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('sends offset: 0 and size: 1000 in params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getChangeTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ offset: 0, size: 1000 })
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getChangeTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('maps objectList items to the expected shape', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 1, name: 'Standard', removed: false, colourCode: '#aabbcc' }],
    })
    const result = await getChangeTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      key: 1,
      id: 1,
      value: 1,
      text: 'Standard',
      label: 'Standard',
      archived: false,
      color: '#aabbcc',
    })
  })

  it('maps multiple items preserving order', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Standard', removed: false, colourCode: '#111' },
        { id: 2, name: 'Emergency', removed: true, colourCode: '#222' },
      ],
    })
    const result = await getChangeTypeApi()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe(1)
    expect(result[1].id).toBe(2)
    expect(result[1].archived).toBe(true)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getChangeTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await getChangeTypeApi()
    expect(result).toEqual([])
  })
})
