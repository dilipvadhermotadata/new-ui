import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/software-type', () => ({
  transformSoftwareType: vi.fn((p) => p),
}))

import { isPortalLogin } from '@utils/auth'
import { fetchSoftwareTypeApi } from '../api.js'

describe('fetchSoftwareTypeApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /asset/softwaretype/search/byqual with empty body', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await fetchSoftwareTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/asset/softwaretype/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('sends size: 1000 and offset: 0 in params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await fetchSoftwareTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ size: 1000, offset: 0 })
  })

  it('merges provided params into the request params', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await fetchSoftwareTypeApi({ archived: true })
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true, size: 1000, offset: 0 })
  })

  it('sends notify: false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await fetchSoftwareTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.notify).toBe(false)
  })

  it('calls transformSoftwareType for each item in objectList', async () => {
    const { transformSoftwareType } = await import('@data/software-type')
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, objOrder: 1, name: 'Freeware' },
        { id: 2, objOrder: 2, name: 'Commercial' },
      ],
    })
    await fetchSoftwareTypeApi()
    expect(transformSoftwareType).toHaveBeenCalledTimes(2)
  })

  it('sorts items by objOrder before transforming', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [
        { id: 3, objOrder: 3, name: 'C' },
        { id: 1, objOrder: 1, name: 'A' },
        { id: 2, objOrder: 2, name: 'B' },
      ],
    })
    const { transformSoftwareType } = await import('@data/software-type')
    transformSoftwareType.mockImplementation((p) => p)
    const result = await fetchSoftwareTypeApi()
    expect(result[0].objOrder).toBe(1)
    expect(result[1].objOrder).toBe(2)
    expect(result[2].objOrder).toBe(3)
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await fetchSoftwareTypeApi()
    expect(result).toEqual([])
  })

  it('returns empty array when objectList is empty', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    const result = await fetchSoftwareTypeApi()
    expect(result).toEqual([])
  })

  it('uses default empty params when called with no arguments', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await fetchSoftwareTypeApi()
    const config = Api.post.mock.calls[0][2]
    expect(config.params.size).toBe(1000)
    expect(config.params.offset).toBe(0)
  })

  it('calls POST /cportal/asset/softwaretype/search/byqual on the support portal', async () => {
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await fetchSoftwareTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/asset/softwaretype/search/byqual',
      {},
      expect.any(Object)
    )
  })
})
