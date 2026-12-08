/**
 * @testType Unit
 * @covers src/modules/patch-management/api/red-hat-patch-settings-api.js
 * @description Tests API functions for Red Hat patch settings, covering server configuration
 * retrieval/update and Red Hat repository listing with data transformation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/red-hat-patch', () => ({
  transformRedHatPatch: vi.fn((d) => ({ ...d, transformed: true })),
  transformRedhatRepos: vi.fn((d) => ({ ...d, repoTransformed: true })),
  transformRedHatPatchForServer: vi.fn((d) => ({ ...d, forServer: true })),
}))

import {
  getServerSettingsApi,
  updateServerSettingsApi,
  getRedhatReposApi,
  fetchNowApi,
} from '../red-hat-patch-settings-api'

describe('red-hat-patch-settings-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getServerSettingsApi', () => {
    it('calls GET /redhat/satelliteconfig', async () => {
      Api.get.mockResolvedValueOnce({ url: 'http://test' })
      await getServerSettingsApi()
      expect(Api.get).toHaveBeenCalledWith('/redhat/satelliteconfig')
    })

    it('returns transformed result', async () => {
      Api.get.mockResolvedValueOnce({ url: 'http://test' })
      const result = await getServerSettingsApi()
      expect(result).toHaveProperty('transformed', true)
    })
  })

  describe('updateServerSettingsApi', () => {
    it('calls PATCH /redhat/satelliteconfig with transformed data', async () => {
      Api.patch.mockResolvedValueOnce({ url: 'http://test' })
      await updateServerSettingsApi({ url: 'http://test' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/redhat/satelliteconfig',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('getRedhatReposApi', () => {
    it('calls POST /redhatrepos/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRedhatReposApi(10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/redhatrepos/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
    })

    it('returns transformed repo items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'repo1' }],
        totalCount: 1,
      })
      const result = await getRedhatReposApi(10, 0)
      expect(result.items[0]).toHaveProperty('repoTransformed', true)
      expect(result.total).toBe(1)
    })

    it('defaults limit to 1000 and offset to 0', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRedhatReposApi()
      expect(Api.post).toHaveBeenCalledWith(
        '/redhatrepos/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })
  })

  describe('fetchNowApi', () => {
    it('calls GET /fetch/repoData', async () => {
      Api.get.mockResolvedValueOnce({})
      await fetchNowApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/fetch/repoData',
        expect.any(Object)
      )
    })
  })
})
