import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/depreciation', () => ({
  transformDepreciation: vi.fn((d) => ({ ...d, _transformed: true })),
  transformDepreciationForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import { transformDepreciation, transformDepreciationForServer } from '@/data/depreciation'
import {
  getProductDepreciationApi,
  createDepreciationApi,
  updateDepreciationApi,
  getDepreciationByDerivationApi,
} from '../depreciation-api'

describe('depreciation-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getProductDepreciationApi', () => {
    it('gets the first depreciation for a product without notifications', async () => {
      api.get.mockResolvedValue({})
      await getProductDepreciationApi(12)
      expect(api.get).toHaveBeenCalledWith('/asset/product/12/assetdepreciation/getfirst', {
        notify: false,
      })
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 4 })
      await expect(getProductDepreciationApi(12)).resolves.toEqual({
        id: 4,
        _transformed: true,
      })
    })

    it('swallows a rejection and resolves with an empty object', async () => {
      api.get.mockRejectedValue(new Error('no depreciation configured'))
      await expect(getProductDepreciationApi(12)).resolves.toEqual({})
    })

    it('does not transform when the request rejects', async () => {
      api.get.mockRejectedValue(new Error('nope'))
      await getProductDepreciationApi(12)
      expect(transformDepreciation).not.toHaveBeenCalled()
    })
  })

  describe('createDepreciationApi', () => {
    it('posts to the module and ref scoped url', async () => {
      api.post.mockResolvedValue({})
      await createDepreciationApi('product', 3, { rate: 10 })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/product/3/assetdepreciation',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends the server-transformed payload', async () => {
      api.post.mockResolvedValue({})
      await createDepreciationApi('product', 3, { rate: 10 })
      expect(transformDepreciationForServer).toHaveBeenCalledWith({ rate: 10 })
      expect(api.post.mock.calls[0][1]).toEqual({ rate: 10, _server: true })
    })

    it('sends the configured success message key', async () => {
      api.post.mockResolvedValue({})
      await createDepreciationApi('product', 3, {})
      expect(api.post.mock.calls[0][2]).toEqual({ message: 'configured_successfully' })
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 8 })
      await expect(createDepreciationApi('product', 3, {})).resolves.toEqual({
        id: 8,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createDepreciationApi('product', 3, {})).rejects.toThrow('create failed')
    })
  })

  describe('updateDepreciationApi', () => {
    it('patches the depreciation by its id', async () => {
      api.patch.mockResolvedValue({})
      await updateDepreciationApi({ id: 21, rate: 5 })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/assetdepreciation/21',
        { id: 21, rate: 5, _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 21 })
      await expect(updateDepreciationApi({ id: 21 })).resolves.toEqual({
        id: 21,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateDepreciationApi({ id: 21 })).rejects.toThrow('update failed')
    })
  })

  describe('getDepreciationByDerivationApi', () => {
    it('builds the url from module name and ref id', async () => {
      api.get.mockResolvedValue({})
      await getDepreciationByDerivationApi('product', 9, 'straight_line')
      expect(api.get).toHaveBeenCalledWith(
        '/asset/product/assetdepreciation/byid/9/getByDerivation',
        expect.any(Object)
      )
    })

    it('passes the derivation as a param and disables notifications', async () => {
      api.get.mockResolvedValue({})
      await getDepreciationByDerivationApi('product', 9, 'straight_line')
      expect(api.get.mock.calls[0][1]).toEqual({
        params: { derivation: 'straight_line' },
        notify: false,
      })
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ id: 2 })
      await expect(getDepreciationByDerivationApi('product', 9, 'straight_line')).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection (unlike getProductDepreciationApi it has no catch)', async () => {
      api.get.mockRejectedValue(new Error('derivation failed'))
      await expect(getDepreciationByDerivationApi('product', 9, 'straight_line')).rejects.toThrow(
        'derivation failed'
      )
    })
  })
})
