import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'
import { isPortalLogin } from '@utils/auth'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import { getReleaseTypeApi } from '../api.js'

describe('getReleaseTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /release/releasetype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/release/releasetype/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('does not include archived param when archived is false (default)', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('includes archived: true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('sends offset: 0 and size: 1000 in params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ offset: 0, size: 1000 })
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('maps objectList items to the expected shape', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 10, name: 'Major', removed: false, colourCode: '#ff1122' }],
    })
    const result = await getReleaseTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      key: 10,
      id: 10,
      value: 10,
      text: 'Major',
      label: 'Major',
      archived: false,
      color: '#ff1122',
    })
  })

  it('maps multiple items preserving order', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Major', removed: false, colourCode: '#111' },
        { id: 2, name: 'Minor', removed: true, colourCode: '#222' },
      ],
    })
    const result = await getReleaseTypeApi()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe(1)
    expect(result[1].archived).toBe(true)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getReleaseTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await getReleaseTypeApi()
    expect(result).toEqual([])
  })
})

describe('getReleaseTypeApi on the support portal', () => {
  it('calls POST /cportal/release/releasetype/search/byqual', async () => {
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/release/releasetype/search/byqual',
      {},
      expect.any(Object)
    )
  })
})
