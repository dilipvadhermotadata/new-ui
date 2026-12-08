/**
 * @testType Unit
 * @covers src/modules/patch-management/api/suse-enterprise-linux-api.js
 * @description Tests API functions for SUSE Enterprise Linux patch settings, covering
 * repository and token CRUD operations with data transformation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/suse-enterprise-linux', () => ({
  transformSuseRepository: vi.fn((d) => ({ ...d, repoTransformed: true })),
  transformSuseToken: vi.fn((d) => ({ ...d, tokenTransformed: true })),
  transformSuseTokenServer: vi.fn((d) => ({ ...d, serverTransformed: true })),
}))

import {
  getSuseRepositoriesApi,
  getSuseTokensApi,
  updateSuseTokenApi,
} from '../suse-enterprise-linux-api'

describe('suse-enterprise-linux-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSuseRepositoriesApi', () => {
    it('calls POST /suse/repository/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSuseRepositoriesApi(10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/suse/repository/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('returns transformed repository items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getSuseRepositoriesApi(10, 0)
      expect(result.items[0]).toHaveProperty('repoTransformed', true)
      expect(result.total).toBe(1)
    })

    it('defaults limit to 10', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSuseRepositoriesApi()
      expect(Api.post).toHaveBeenCalledWith(
        '/suse/repository/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 10 }),
        })
      )
    })
  })

  describe('getSuseTokensApi', () => {
    it('calls POST /suse/token/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSuseTokensApi(10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/suse/token/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('returns transformed token items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, token: 'abc' }],
        totalCount: 1,
      })
      const result = await getSuseTokensApi(10, 0)
      expect(result.items[0]).toHaveProperty('tokenTransformed', true)
      expect(result.total).toBe(1)
    })
  })

  describe('updateSuseTokenApi', () => {
    it('calls PATCH /suse/token/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5, token: 'new' })
      await updateSuseTokenApi(5, { token: 'new' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/suse/token/5',
        { token: 'new' },
        expect.any(Object)
      )
    })

    it('returns server-transformed result', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateSuseTokenApi(5, { token: 'new' })
      expect(result).toHaveProperty('serverTransformed', true)
    })
  })
})
