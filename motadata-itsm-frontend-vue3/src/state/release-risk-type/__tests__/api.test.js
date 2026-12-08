import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'
import { isPortalLogin } from '@utils/auth'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import { getReleaseRiskTypeApi } from '../api.js'

describe('getReleaseRiskTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /release/risktype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseRiskTypeApi()
    expect(Api.post).toHaveBeenCalledWith('/release/risktype/search/byqual', {}, expect.any(Object))
  })

  it('does not include archived param when archived is false (default)', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseRiskTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('includes archived: true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseRiskTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('sends offset: 0 and size: 1000 in params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseRiskTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ offset: 0, size: 1000 })
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseRiskTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('maps objectList items to the expected shape', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 3, name: 'Medium Risk', removed: false, colourCode: '#ffaa00' }],
    })
    const result = await getReleaseRiskTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      key: 3,
      id: 3,
      value: 3,
      text: 'Medium Risk',
      label: 'Medium Risk',
      archived: false,
      color: '#ffaa00',
    })
  })

  it('maps multiple items preserving order', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Low Risk', removed: false, colourCode: '#0f0' },
        { id: 2, name: 'Critical', removed: true, colourCode: '#f00' },
      ],
    })
    const result = await getReleaseRiskTypeApi()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe(1)
    expect(result[1].archived).toBe(true)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getReleaseRiskTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await getReleaseRiskTypeApi()
    expect(result).toEqual([])
  })
})

describe('getReleaseRiskTypeApi on the support portal', () => {
  it('calls POST /cportal/release/risktype/search/byqual', async () => {
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getReleaseRiskTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/release/risktype/search/byqual',
      {},
      expect.any(Object)
    )
  })
})
