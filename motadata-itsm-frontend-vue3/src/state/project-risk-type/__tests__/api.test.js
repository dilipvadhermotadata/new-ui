import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
import Api from '@api'

import { getProjectRiskTypeApi } from '../api.js'

describe('getProjectRiskTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /project/risktype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProjectRiskTypeApi()
    expect(Api.post).toHaveBeenCalledWith('/project/risktype/search/byqual', {}, expect.any(Object))
  })

  it('does not include archived param when archived is false (default)', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProjectRiskTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('includes archived: true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProjectRiskTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('sends offset: 0 and size: 1000 in params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProjectRiskTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ offset: 0, size: 1000 })
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getProjectRiskTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('maps objectList items to the expected shape', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 6, name: 'High Project Risk', removed: false, colourCode: '#cc0000' }],
    })
    const result = await getProjectRiskTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      key: 6,
      id: 6,
      value: 6,
      text: 'High Project Risk',
      label: 'High Project Risk',
      archived: false,
      color: '#cc0000',
    })
  })

  it('maps multiple items preserving order', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Low', removed: false, colourCode: '#0f0' },
        { id: 2, name: 'High', removed: true, colourCode: '#f00' },
      ],
    })
    const result = await getProjectRiskTypeApi()
    expect(result).toHaveLength(2)
    expect(result[0].id).toBe(1)
    expect(result[1].archived).toBe(true)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getProjectRiskTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await getProjectRiskTypeApi()
    expect(result).toEqual([])
  })
})
