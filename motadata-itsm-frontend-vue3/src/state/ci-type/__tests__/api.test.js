import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/asset-type', () => ({
  transformAssetTypeRecursive: vi.fn((d) => d),
}))

import { getCITypeApi } from '../api.js'

describe('CI Type API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getCITypeApi', () => {
    it('calls GET to /cmdb/citype when logged in', async () => {
      Api.get.mockResolvedValueOnce([])
      await getCITypeApi()
      expect(Api.get).toHaveBeenCalledWith('/cmdb/citype', expect.any(Object))
    })

    it('calls GET to /public/cmdb/citype when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce([])
      await getCITypeApi()
      expect(Api.get).toHaveBeenCalledWith('/public/cmdb/citype', expect.any(Object))
    })

    it('calls with loader false', async () => {
      Api.get.mockResolvedValueOnce([])
      await getCITypeApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ loader: false })
      )
    })

    it('calls with notify false', async () => {
      Api.get.mockResolvedValueOnce([])
      await getCITypeApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('does not include archived param by default', async () => {
      Api.get.mockResolvedValueOnce([])
      await getCITypeApi()
      const callParams = Api.get.mock.calls[0][1].params
      expect(callParams).not.toHaveProperty('archived')
    })

    it('includes archived param when archived is true', async () => {
      Api.get.mockResolvedValueOnce([])
      await getCITypeApi(true)
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ archived: true }) })
      )
    })

    it('passes response through transformAssetTypeRecursive', async () => {
      const { transformAssetTypeRecursive } = await import('@data/asset-type')
      Api.get.mockResolvedValueOnce([{ node: { objOrder: 1 } }])
      await getCITypeApi()
      expect(transformAssetTypeRecursive).toHaveBeenCalled()
    })
  })
})
