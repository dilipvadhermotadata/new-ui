import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/asset-type', () => ({
  transformAssetTypeRecursive: vi.fn((d) => d),
}))

import { getAssetsApi } from '../api.js'

describe('Asset Type API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAssetsApi', () => {
    it('calls GET to /asset/assettype when logged in', async () => {
      Api.get.mockResolvedValueOnce([])
      await getAssetsApi()
      expect(Api.get).toHaveBeenCalledWith('/asset/assettype', expect.any(Object))
    })

    it('calls GET to /public/asset/assettype when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce([])
      await getAssetsApi()
      expect(Api.get).toHaveBeenCalledWith('/public/asset/assettype', expect.any(Object))
    })

    it('calls with loader false', async () => {
      Api.get.mockResolvedValueOnce([])
      await getAssetsApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ loader: false })
      )
    })

    it('calls with notify false', async () => {
      Api.get.mockResolvedValueOnce([])
      await getAssetsApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('does not include archived param by default', async () => {
      Api.get.mockResolvedValueOnce([])
      await getAssetsApi()
      const callParams = Api.get.mock.calls[0][1].params
      expect(callParams).not.toHaveProperty('archived')
    })

    it('includes archived param when archived is true', async () => {
      Api.get.mockResolvedValueOnce([])
      await getAssetsApi(true)
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ archived: true }) })
      )
    })

    it('passes response through transformAssetTypeRecursive', async () => {
      const { transformAssetTypeRecursive } = await import('@data/asset-type')
      Api.get.mockResolvedValueOnce([{ node: { objOrder: 1 } }])
      await getAssetsApi()
      expect(transformAssetTypeRecursive).toHaveBeenCalled()
    })
  })
})
