import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'
import { isPortalLogin } from '@utils/auth'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import { getReleaseReasonTypeApi } from '../api.js'

describe('getReleaseReasonTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /release/reasontype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseReasonTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/release/reasontype/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('does not include archived param when archived is false (default)', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseReasonTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('includes archived: true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseReasonTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('sends offset: 0 and size: 1000 in params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseReasonTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ offset: 0, size: 1000 })
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseReasonTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('maps objectList items to the expected shape', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 5, name: 'Bug Fix', removed: false, colourCode: '#336699' }],
    })
    const result = await getReleaseReasonTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      key: 5,
      id: 5,
      value: 5,
      text: 'Bug Fix',
      label: 'Bug Fix',
      archived: false,
      color: '#336699',
    })
  })

  it('maps multiple items preserving order', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Feature', removed: false, colourCode: '#aaa' },
        { id: 2, name: 'Hotfix', removed: true, colourCode: '#bbb' },
      ],
    })
    const result = await getReleaseReasonTypeApi()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe(1)
    expect(result[1].archived).toBe(true)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getReleaseReasonTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await getReleaseReasonTypeApi()
    expect(result).toEqual([])
  })
})

describe('getReleaseReasonTypeApi on the support portal', () => {
  it('calls POST /cportal/release/reasontype/search/byqual', async () => {
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseReasonTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/release/reasontype/search/byqual',
      {},
      expect.any(Object)
    )
  })
})
