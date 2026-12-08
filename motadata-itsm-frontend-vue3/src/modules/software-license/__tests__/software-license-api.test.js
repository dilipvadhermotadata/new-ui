/**
 * Test type: Unit (API wrapper)
 * Covers: URL building, payload transform, and response transform for software-license-api.js
 * One module + mocked HTTP client.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((item) => ({ ...item, _assetTransformed: true })),
}))

vi.mock('@data/software-license', () => ({
  transformSoftwareLicense: vi.fn((item) => ({ ...item, _licenseTransformed: true })),
  transformSoftwareLicenseForServer: vi.fn((item) => ({
    ...item,
    _serverTransformed: true,
  })),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ _flat: true, quals })),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  getAgentBasedAssetsApi,
  searchByQualApi,
  addSoftwareLicenseApi,
  getSoftwareLicenseApi,
  updateSoftwareLicenseApi,
  deleteSoftwareLicenseApi,
  bulkDeleteApi,
  searchSoftwareLicenseInstallationApi,
} from '@modules/software-license/software-license-api'

import { transformAssetForList } from '@data/asset'
import { transformSoftwareLicense, transformSoftwareLicenseForServer } from '@data/software-license'
import { buildFlatQualificationStructure } from '@data/qualification'

describe('SoftwareLicense API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getAgentBasedAssetsApi ──
  describe('getAgentBasedAssetsApi', () => {
    it('calls POST /asset/softwareLicense/installation/allocation/:id/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareLicense/installation/allocation/42/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('passes limit and offset as params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 25, offset: 50 }),
        })
      )
    })

    it('defaults limit to 1000 when undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('defaults offset to 0 when falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, 10, null)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
      )
    })

    it('merges additionalParams into query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, 10, 0, { extra: 'param' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ extra: 'param' }) })
      )
    })

    it('builds qualDetails when searchCriteria.quals is non-empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, { quals: [{ field: 'a' }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ field: 'a' }])
    })

    it('sends qualDetails undefined when no quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        { qualDetails: undefined },
        expect.any(Object)
      )
    })

    it('transforms response items with transformAssetForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getAgentBasedAssetsApi(42, null, 10, 0)
      expect(transformAssetForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]._assetTransformed).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getAgentBasedAssetsApi(42, null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('uses notify:false config', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAgentBasedAssetsApi(42, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })
  })

  // ── searchByQualApi ──
  describe('searchByQualApi', () => {
    it('calls POST /asset/softwareLicense/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchByQualApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareLicense/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes qualDetails when qualifications provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = { _flat: true }
      await searchByQualApi(quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareLicense/search/byqual',
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('omits qualDetails when qualifications falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchByQualApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareLicense/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('passes sort_by when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchByQualApi(null, 10, 0, '-name')
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: '-name' }) })
      )
    })

    it('omits sort_by when sortedColumn not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchByQualApi(null, 10, 0)
      const callConfig = api.post.mock.calls[0][2]
      expect(callConfig.params.sort_by).toBeUndefined()
    })

    it('defaults limit to 1000 when undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchByQualApi(null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('transforms items with transformSoftwareLicense', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchByQualApi(null, 10, 0)
      expect(transformSoftwareLicense).toHaveBeenCalled()
      expect(result.items[0]._licenseTransformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('returns empty items when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchByQualApi(null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  // ── addSoftwareLicenseApi ──
  describe('addSoftwareLicenseApi', () => {
    it('calls POST /asset/softwareLicense', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await addSoftwareLicenseApi({ name: 'L1' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareLicense',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms payload with transformSoftwareLicenseForServer', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await addSoftwareLicenseApi({ name: 'L1' })
      expect(transformSoftwareLicenseForServer).toHaveBeenCalledWith({ name: 'L1' })
    })

    it('passes a success message in config', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await addSoftwareLicenseApi({ name: 'L1' })
      const callConfig = api.post.mock.calls[0][2]
      expect(callConfig.message).toBeDefined()
    })

    it('transforms response with transformSoftwareLicense', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await addSoftwareLicenseApi({ name: 'L1' })
      expect(transformSoftwareLicense).toHaveBeenCalled()
      expect(result._licenseTransformed).toBe(true)
    })
  })

  // ── getSoftwareLicenseApi ──
  describe('getSoftwareLicenseApi', () => {
    it('calls GET /asset/softwareLicense/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      await getSoftwareLicenseApi(7)
      expect(api.get).toHaveBeenCalledWith('/asset/softwareLicense/7')
    })

    it('transforms response with transformSoftwareLicense', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      const result = await getSoftwareLicenseApi(7)
      expect(transformSoftwareLicense).toHaveBeenCalled()
      expect(result._licenseTransformed).toBe(true)
    })
  })

  // ── updateSoftwareLicenseApi ──
  describe('updateSoftwareLicenseApi', () => {
    it('calls PATCH /asset/softwareLicense/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateSoftwareLicenseApi({ id: 1, name: 'X' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/softwareLicense/1',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms payload with transformSoftwareLicenseForServer', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateSoftwareLicenseApi({ id: 1, name: 'X' })
      expect(transformSoftwareLicenseForServer).toHaveBeenCalledWith({ id: 1, name: 'X' })
    })

    it('uses default success message when none provided', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateSoftwareLicenseApi({ id: 1 })
      const callConfig = api.patch.mock.calls[0][2]
      expect(callConfig.message).toBeDefined()
    })

    it('uses custom message when provided', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateSoftwareLicenseApi({ id: 1 }, 'custom msg')
      const callConfig = api.patch.mock.calls[0][2]
      expect(callConfig.message).toBe('custom msg')
    })

    it('transforms response with transformSoftwareLicense', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateSoftwareLicenseApi({ id: 1 })
      expect(transformSoftwareLicense).toHaveBeenCalled()
      expect(result._licenseTransformed).toBe(true)
    })
  })

  // ── deleteSoftwareLicenseApi ──
  describe('deleteSoftwareLicenseApi', () => {
    it('calls DELETE /asset/softwareLicense/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSoftwareLicenseApi(99)
      expect(api.delete).toHaveBeenCalledWith('/asset/softwareLicense/99', expect.any(Object))
    })

    it('passes a success message in config', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSoftwareLicenseApi(99)
      const callConfig = api.delete.mock.calls[0][1]
      expect(callConfig.message).toBeDefined()
    })
  })

  // ── bulkDeleteApi ──
  describe('bulkDeleteApi', () => {
    it('calls DELETE /asset/softwareLicense/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith(
        '/asset/softwareLicense/bulk/delete',
        expect.any(Object)
      )
    })

    it('sends ids in body as userIds', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([4, 5])
      const callConfig = api.delete.mock.calls[0][1]
      expect(callConfig.data).toEqual({ userIds: [4, 5] })
    })

    it('passes a success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([1])
      const callConfig = api.delete.mock.calls[0][1]
      expect(callConfig.message).toBeDefined()
    })
  })

  // ── searchSoftwareLicenseInstallationApi ──
  describe('searchSoftwareLicenseInstallationApi', () => {
    it('calls POST /asset/softwareLicense/installation/:id/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchSoftwareLicenseInstallationApi(7, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/softwareLicense/installation/7/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes qualDetails when qualifications provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = { _flat: true }
      await searchSoftwareLicenseInstallationApi(7, quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('omits qualDetails when qualifications falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchSoftwareLicenseInstallationApi(7, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(expect.any(String), {}, expect.any(Object))
    })

    it('defaults limit to 1000 when undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchSoftwareLicenseInstallationApi(7, null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('merges additionalUrlParams into query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchSoftwareLicenseInstallationApi(7, null, 10, 0, { extra: 'val' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ extra: 'val' }) })
      )
    })

    it('passes notification.error.message', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchSoftwareLicenseInstallationApi(7, null, 10, 0)
      const callConfig = api.post.mock.calls[0][2]
      expect(callConfig.notification).toBeDefined()
      expect(callConfig.notification.error).toBeDefined()
      expect(callConfig.notification.error.message).toBeDefined()
    })

    it('transforms items with transformAssetForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await searchSoftwareLicenseInstallationApi(7, null, 10, 0)
      expect(transformAssetForList).toHaveBeenCalledTimes(2)
      expect(result.items[0]._assetTransformed).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchSoftwareLicenseInstallationApi(7, null, 10, 0)
      expect(result.items).toEqual([])
    })
  })
})
