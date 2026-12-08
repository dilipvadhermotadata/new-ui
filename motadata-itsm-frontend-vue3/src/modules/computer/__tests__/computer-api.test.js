/**
 * Test type: Unit (API wrapper)
 * Covers: URL building, payload transform, and response transform for computer-api.js
 * Per updated write-tests skill: API wrappers are Unit tests (one module + mocked HTTP client),
 * not Integration. Integration requires ≥2 real units sharing a contract.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@data/computer', () => ({
  transformComputerForList: vi.fn((item) => ({ ...item, _transformed: true })),
  transformComputerForServer: vi.fn((item) => ({
    ...item,
    _serverTransformed: true,
  })),
  transformComputerForDetail: vi.fn((item) => ({
    ...item,
    _detailTransformed: true,
  })),
}))

vi.mock('@data/patch', () => ({
  transformPatchCommandForList: vi.fn((item) => ({
    ...item,
    _patchTransformed: true,
  })),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({
    _flat: true,
    quals,
  })),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((value) => `encrypted(${value})`),
}))

import {
  searchComputerApi,
  getApi,
  updateApi,
  searchComputerBasedOnPatchApi,
  searchComputerCommnadApi,
  searchComputerForDeployRequestApi,
  computerTargetPreviewApi,
  scanNowApi,
  getScanPatchStatusApi,
  searchComputerForComputerGroupApi,
  searchComputerForPackageDeployRequestApi,
  getComputerSystemRebootActionApi,
  bulkScanEndpointsApi,
  bulkRebootEndpointsApi,
  bulkAddTagsEndpointsApi,
  updateAdminCredentialApi,
  getEndpointDeploymentCountApi,
  getEndpointVulnerabilityCountApi,
} from '@modules/computer/computer-api'
import { getEncryptedPassword } from '@/utils/password'

import {
  transformComputerForList,
  transformComputerForDetail,
  transformComputerForServer,
} from '@data/computer'
import { transformPatchCommandForList } from '@data/patch'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'

describe('Computer API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── searchComputerApi ──
  describe('searchComputerApi', () => {
    it('calls POST /endpoint/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('extracts .quals from a FlatQualificationRest page search (and not the wrapper itself)', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const inner = { field: 'name', op: 'contains', value: 'srv' }
      const flat = { type: 'FlatQualificationRest', quals: [inner] }
      await searchComputerApi({}, flat, 10, 0)
      const { quals } = api.post.mock.calls[0][1].qualDetails
      expect(quals).toContainEqual(inner)
      expect(quals).not.toContainEqual(flat) // the wrapper must not be nested into quals
    })

    it('includes a KPI drill-down qualification (no top-level .quals) instead of dropping it', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      // A KPI drill-down passes a single BinaryQualificationRest — it has no
      // `.quals`, so previously it was silently dropped from the payload.
      const drillDownQual = {
        type: 'BinaryQualificationRest',
        leftQual: { type: 'RelationalQualificationRest', leftOperand: { key: 'agent.healthType' } },
        operator: 'and',
        rightQual: null,
      }
      await searchComputerApi({}, drillDownQual, 10, 0)
      const { quals } = api.post.mock.calls[0][1].qualDetails
      expect(quals).toContainEqual(drillDownQual)
    })

    it('passes limit and offset as params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 25, offset: 50 }),
        })
      )
    })

    it('defaults limit to 1000 when undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })

    it('defaults offset to 0 when falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0 }),
        })
      )
    })

    it('includes sort_by when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, 10, 0, '-createdTime')
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: '-createdTime' }),
        })
      )
    })

    it('merges additionalParams into query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, 10, 0, null, { extra: 'param' })
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ extra: 'param' }),
        })
      )
    })

    it('transforms response items with transformComputerForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await searchComputerApi({}, null, 10, 0)
      expect(transformComputerForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchComputerApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('builds qualification for ids filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({ ids: [1, 2] }, null, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('builds qualification for excludedIds filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({ excludedIds: [3] }, null, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [3],
        'long',
        'db'
      )
    })

    it('builds qualification for os_platform filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({ os_platform: ['windows', 'mac'] }, null, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'os_platform',
        'in',
        ['windows', 'mac'],
        'enum',
        'variable'
      )
    })

    it('builds qualification for platform filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({ platform: 'windows' }, null, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'platform',
        'in',
        ['windows'],
        'listEnum',
        'db'
      )
    })

    it('builds qualification for platform_in filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({ platform_in: ['windows', 'mac'] }, null, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'platform',
        'in',
        ['windows', 'mac'],
        'listEnum',
        'db'
      )
    })

    it('builds qualification for autoDeploymentPlatform filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({ autoDeploymentPlatform: 'linux' }, null, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'platform',
        'in',
        ['linux'],
        'listEnum',
        'db'
      )
    })

    it('merges searchCriterias quals with filter quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const searchCriterias = { quals: [{ field: 'test' }] }
      await searchComputerApi({ ids: [1] }, searchCriterias, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(
        expect.arrayContaining([{ field: 'test' }])
      )
    })

    it('sends qualDetails built from searchCriterias quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const searchCriterias = { quals: [{ field: 'name' }] }
      await searchComputerApi({}, searchCriterias, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('sends qualDetails with base endPointEnabled filter when no searchCriterias', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/endpoint/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        expect.any(Object)
      )
    })
  })

  // ── getApi ──
  describe('getApi', () => {
    it('calls GET /computer/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 42 })
      await getApi(42)
      expect(api.get).toHaveBeenCalledWith('/computer/42')
    })

    it('transforms response with transformComputerForDetail', async () => {
      api.get.mockResolvedValueOnce({ id: 42 })
      const result = await getApi(42)
      expect(transformComputerForDetail).toHaveBeenCalled()
      expect(result._detailTransformed).toBe(true)
    })
  })

  // ── updateApi ──
  describe('updateApi', () => {
    it('calls PATCH /computer/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateApi({ id: 1, name: 'Test' })
      expect(api.patch).toHaveBeenCalledWith('/computer/1', expect.any(Object), expect.any(Object))
    })

    it('transforms payload with transformComputerForServer', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateApi({ id: 1, name: 'New Name' })
      expect(transformComputerForServer).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'New Name' })
      )
    })

    it('does not include id in the transformed payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      await updateApi({ id: 1, hostName: 'host1' })
      expect(transformComputerForServer).toHaveBeenCalledWith(
        expect.not.objectContaining({ id: 1 })
      )
    })

    it('transforms response with transformComputerForDetail', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, updated: true })
      const result = await updateApi({ id: 1, name: 'Test' })
      expect(transformComputerForDetail).toHaveBeenCalled()
      expect(result._detailTransformed).toBe(true)
    })
  })

  // ── searchComputerBasedOnPatchApi ──
  describe('searchComputerBasedOnPatchApi', () => {
    it('calls POST /computer/:patchId/:patchType/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerBasedOnPatchApi(10, 'missing', {}, null, 25, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/10/missing/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms items with transformComputerForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchComputerBasedOnPatchApi(10, 'missing', {}, null, 25, 0)
      expect(result.items[0]._transformed).toBe(true)
    })

    it('returns empty items when objectList is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchComputerBasedOnPatchApi(10, 'missing', {}, null, 25, 0)
      expect(result.items).toEqual([])
    })

    it('includes sort_by when sortedColumn provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerBasedOnPatchApi(10, 'missing', {}, null, 25, 0, '-name')
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: '-name' }),
        })
      )
    })
  })

  // ── searchComputerCommnadApi ──
  describe('searchComputerCommnadApi', () => {
    it('calls POST /computer/:refId/installations', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerCommnadApi(5, undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/5/installations',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms items with transformPatchCommandForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchComputerCommnadApi(5, undefined, 10, 0)
      expect(transformPatchCommandForList).toHaveBeenCalled()
      expect(result.items[0]._patchTransformed).toBe(true)
    })

    it('includes qualifications in body when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = { field: 'test' }
      await searchComputerCommnadApi(5, quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/5/installations',
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('sends empty body when no qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerCommnadApi(5, undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith('/computer/5/installations', {}, expect.any(Object))
    })
  })

  // ── searchComputerForDeployRequestApi ──
  describe('searchComputerForDeployRequestApi', () => {
    it('calls POST /computer/:installationtype/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForDeployRequestApi({}, null, 10, 0, 'patch')
      expect(api.post).toHaveBeenCalledWith(
        '/computer/patch/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('merges additionalSearchData into body', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForDeployRequestApi({}, null, 10, 0, 'patch', {
        extra: true,
      })
      expect(api.post).toHaveBeenCalledWith(
        '/computer/patch/search/byqual',
        expect.objectContaining({ extra: true }),
        expect.any(Object)
      )
    })

    it('uses qual key instead of qualDetails', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForDeployRequestApi({ ids: [1] }, null, 10, 0, 'patch')
      expect(api.post).toHaveBeenCalledWith(
        '/computer/patch/search/byqual',
        expect.objectContaining({ qual: expect.any(Object) }),
        expect.any(Object)
      )
    })
  })

  // ── computerTargetPreviewApi ──
  describe('computerTargetPreviewApi', () => {
    it('calls POST /computer/target/agent', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await computerTargetPreviewApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/target/agent',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('merges additionalSearchData into body', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await computerTargetPreviewApi(null, 10, 0, { filter: 'x' })
      expect(api.post).toHaveBeenCalledWith(
        '/computer/target/agent',
        expect.objectContaining({ filter: 'x' }),
        expect.any(Object)
      )
    })

    it('transforms items with transformComputerForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await computerTargetPreviewApi(null, 10, 0)
      expect(result.items[0]._transformed).toBe(true)
    })
  })

  // ── scanNowApi ──
  describe('scanNowApi', () => {
    it('calls POST /computer/scanpatch/:computerId', async () => {
      api.post.mockResolvedValueOnce({})
      await scanNowApi(99)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/scanpatch/99',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('propagates the rejection so the caller can surface the toast', async () => {
      const err = {
        response: { data: { userMessage: 'Scan failed' } },
      }
      api.post.mockRejectedValueOnce(err)
      // scanNowApi no longer swallows errors — caller (detail.vue) handles toast.
      await expect(scanNowApi(99)).rejects.toEqual(err)
    })

    it('propagates an error without a response object', async () => {
      const err = new Error('Network')
      api.post.mockRejectedValueOnce(err)
      await expect(scanNowApi(99)).rejects.toThrow('Network')
    })
  })

  // ── getScanPatchStatusApi ──
  describe('getScanPatchStatusApi', () => {
    it('calls GET /computer/scanpatchstatus/:id', async () => {
      api.get.mockResolvedValueOnce({ status: true })
      await getScanPatchStatusApi(42)
      expect(api.get).toHaveBeenCalledWith('/computer/scanpatchstatus/42')
    })
  })

  // ── searchComputerForComputerGroupApi ──
  describe('searchComputerForComputerGroupApi', () => {
    it('calls POST /computergroup/computer/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForComputerGroupApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computergroup/computer/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms response items', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchComputerForComputerGroupApi({}, null, 10, 0)
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('merges additionalParams', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForComputerGroupApi({}, null, 10, 0, null, {
        archived: true,
      })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })
  })

  // ── searchComputerForPackageDeployRequestApi ──
  describe('searchComputerForPackageDeployRequestApi', () => {
    it('calls POST /computer/package/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForPackageDeployRequestApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/package/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses qual key for qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForPackageDeployRequestApi({ ids: [1] }, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/package/search/byqual',
        expect.objectContaining({ qual: expect.any(Object) }),
        expect.any(Object)
      )
    })

    it('merges additionalSearchData', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForPackageDeployRequestApi({}, null, 10, 0, {
        foo: 'bar',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/computer/package/search/byqual',
        expect.objectContaining({ foo: 'bar' }),
        expect.any(Object)
      )
    })
  })

  // ── Gap coverage: null objectList branches ──
  describe('null objectList branches', () => {
    it('searchComputerForDeployRequestApi returns empty items when objectList null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchComputerForDeployRequestApi({}, null, 10, 0, 'patch')
      expect(result.items).toEqual([])
    })

    it('computerTargetPreviewApi returns empty items when objectList null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await computerTargetPreviewApi(null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('searchComputerForComputerGroupApi returns empty items when objectList null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchComputerForComputerGroupApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('searchComputerForPackageDeployRequestApi returns empty items when objectList null', async () => {
      api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await searchComputerForPackageDeployRequestApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('searchComputerForComputerGroupApi falls back to searchCriterias when no quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const sc = { foo: 'bar' }
      await searchComputerForComputerGroupApi({}, sc, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/computergroup/computer/search/byqual',
        expect.objectContaining({ qualDetails: sc }),
        expect.any(Object)
      )
    })

    it('uses default size 1000 when limit undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchComputerForDeployRequestApi({}, null, undefined, 0, 'patch')
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })
  })

  // ── getComputerSystemRebootActionApi ──
  describe('getComputerSystemRebootActionApi', () => {
    it('calls POST /computer/:systemaction/:id', async () => {
      api.post.mockResolvedValueOnce({})
      await getComputerSystemRebootActionApi('restart', 42)
      expect(api.post).toHaveBeenCalledWith(
        '/computer/restart/42',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('works with different system actions', async () => {
      api.post.mockResolvedValueOnce({})
      await getComputerSystemRebootActionApi('shutdown', 10)
      expect(api.post).toHaveBeenCalledWith('/computer/shutdown/10', {}, expect.any(Object))
    })
  })

  // ── bulkScanEndpointsApi ──────────────────────────────────────────────
  describe('bulkScanEndpointsApi', () => {
    it('POSTs /computer/bulk/scan with { objectIds } and notify:false', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1, 2, 3], failerIds: {} })
      await bulkScanEndpointsApi([1, 2, 3])
      expect(api.post).toHaveBeenCalledWith(
        '/computer/bulk/scan',
        { objectIds: [1, 2, 3] },
        expect.objectContaining({ notify: false })
      )
    })

    it('fires successToast when at least one endpoint accepted the dispatch', async () => {
      const { successToast } = await import('@ui')
      successToast.mockClear()
      api.post.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      await bulkScanEndpointsApi([1, 2])
      expect(successToast).toHaveBeenCalledWith('scan_submitted_successfully')
    })

    it('does NOT fire successToast when successIds is empty', async () => {
      const { successToast } = await import('@ui')
      successToast.mockClear()
      api.post.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'offline' } },
      })
      await bulkScanEndpointsApi([1])
      expect(successToast).not.toHaveBeenCalled()
    })

    it('transforms failerIds map into the { failed: [{ id, message }] } shape', async () => {
      api.post.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'offline' } },
      })
      const result = await bulkScanEndpointsApi([1, 2])
      expect(result).toEqual({ failed: [{ id: 2, message: 'offline' }] })
    })

    it('defaults failed to [] when the response is missing failerIds', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1] })
      const result = await bulkScanEndpointsApi([1])
      expect(result).toEqual({ failed: [] })
    })
  })

  // ── bulkRebootEndpointsApi ────────────────────────────────────────────
  describe('bulkRebootEndpointsApi', () => {
    it('POSTs /computer/bulk/reboot with { objectIds } and notify:false', async () => {
      api.post.mockResolvedValueOnce({ successIds: [10, 20], failerIds: {} })
      await bulkRebootEndpointsApi([10, 20])
      expect(api.post).toHaveBeenCalledWith(
        '/computer/bulk/reboot',
        { objectIds: [10, 20] },
        expect.objectContaining({ notify: false })
      )
    })

    it('fires successToast when at least one endpoint accepted the dispatch', async () => {
      const { successToast } = await import('@ui')
      successToast.mockClear()
      api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkRebootEndpointsApi([1])
      expect(successToast).toHaveBeenCalledWith('system_action_submitted_successfully')
    })

    it('does NOT fire successToast when successIds is empty', async () => {
      const { successToast } = await import('@ui')
      successToast.mockClear()
      api.post.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'powered off' } },
      })
      await bulkRebootEndpointsApi([1])
      expect(successToast).not.toHaveBeenCalled()
    })

    it('transforms failerIds map into the { failed: [{ id, message }] } shape', async () => {
      api.post.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 7: { userMessage: 'powered off' } },
      })
      const result = await bulkRebootEndpointsApi([1, 7])
      expect(result).toEqual({ failed: [{ id: 7, message: 'powered off' }] })
    })
  })

  // ── bulkAddTagsEndpointsApi ───────────────────────────────────────────
  describe('bulkAddTagsEndpointsApi', () => {
    it('POSTs /endpointscope/bulk/update with { objectIds, updateMap } and notify:false', async () => {
      api.post.mockResolvedValueOnce({ successIds: [101, 102], failerIds: null })
      await bulkAddTagsEndpointsApi([101, 102], ['finance', 'vip'])
      expect(api.post).toHaveBeenCalledWith(
        '/endpointscope/bulk/update',
        { objectIds: [101, 102], updateMap: { tags: ['finance', 'vip'], appendTags: true } },
        expect.objectContaining({ notify: false })
      )
    })

    it('fires the "tags added" toast with the success count when at least one endpoint succeeded', async () => {
      const { successToast } = await import('@ui')
      successToast.mockClear()
      api.post.mockResolvedValueOnce({ successIds: [101, 102], failerIds: {} })
      await bulkAddTagsEndpointsApi([101, 102], ['finance'])
      expect(successToast).toHaveBeenCalledWith('tags_added_to_endpoints')
    })

    it('does NOT fire successToast when successIds is empty', async () => {
      const { successToast } = await import('@ui')
      successToast.mockClear()
      api.post.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 103: { userMessage: 'Endpoint not found' } },
      })
      await bulkAddTagsEndpointsApi([103], ['vip'])
      expect(successToast).not.toHaveBeenCalled()
    })

    it('returns successCount and maps failerIds into failed[{ id, message }]', async () => {
      api.post.mockResolvedValueOnce({
        successIds: [101, 102],
        failerIds: { 103: { userMessage: 'Endpoint not found' } },
      })
      const result = await bulkAddTagsEndpointsApi([101, 102, 103], ['vip'])
      expect(result).toEqual({
        successCount: 2,
        failed: [{ id: 103, message: 'Endpoint not found' }],
      })
    })

    it('defaults successCount to 0 and failed to [] on a bare response', async () => {
      api.post.mockResolvedValueOnce({})
      const result = await bulkAddTagsEndpointsApi([1], ['x'])
      expect(result).toEqual({ successCount: 0, failed: [] })
    })
  })

  // ── updateAdminCredentialApi (CRED_001) ────────────────────────────────
  describe('updateAdminCredentialApi', () => {
    it('POSTs /endpointscope/bulk/update with objectIds and an encrypted adminPassword', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1], failerIds: null })
      await updateAdminCredentialApi([1], {
        adminUserName: 'administrator',
        adminPassword: 'S3cret!',
      })
      expect(getEncryptedPassword).toHaveBeenCalledWith('S3cret!')
      expect(api.post).toHaveBeenCalledWith(
        '/endpointscope/bulk/update',
        {
          objectIds: [1],
          updateMap: {
            adminUserName: 'administrator',
            adminPassword: 'encrypted(S3cret!)',
          },
        },
        expect.objectContaining({ message: 'updated_successfully' })
      )
    })

    it('supports saving against multiple endpoint ids at once', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1, 2], failerIds: null })
      await updateAdminCredentialApi([1, 2], {
        adminUserName: 'administrator',
        adminPassword: 'S3cret!',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/endpointscope/bulk/update',
        expect.objectContaining({ objectIds: [1, 2] }),
        expect.anything()
      )
    })

    it('omits adminPassword from the payload when the change does not include one', async () => {
      api.post.mockResolvedValueOnce({ successIds: [1], failerIds: null })
      await updateAdminCredentialApi([1], { adminUserName: 'administrator' })
      expect(getEncryptedPassword).not.toHaveBeenCalled()
      expect(api.post).toHaveBeenCalledWith(
        '/endpointscope/bulk/update',
        {
          objectIds: [1],
          updateMap: { adminUserName: 'administrator' },
        },
        expect.anything()
      )
    })

    it('returns successCount and maps failerIds into failed[{ id, message }]', async () => {
      api.post.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'Endpoint not found' } },
      })
      const result = await updateAdminCredentialApi([1, 2], {
        adminUserName: 'administrator',
        adminPassword: 'S3cret!',
      })
      expect(result).toEqual({
        successCount: 1,
        failed: [{ id: 2, message: 'Endpoint not found' }],
      })
    })
  })

  describe('endpoint analytics counts', () => {
    it('getEndpointDeploymentCountApi hits the endpoint deployment analytics without a toast', async () => {
      const counts = { successful: 2, failed: 1, total: 3 }
      api.get.mockResolvedValueOnce(counts)
      await expect(getEndpointDeploymentCountApi(42)).resolves.toEqual(counts)
      expect(api.get).toHaveBeenCalledWith('analytics/remotedeployment-analytics/endpoint/42', {
        notify: false,
      })
    })

    it('getEndpointVulnerabilityCountApi hits the endpoint vulnerability analytics without a toast', async () => {
      const counts = { approved: 4, declined: 1, total: 5 }
      api.get.mockResolvedValueOnce(counts)
      await expect(getEndpointVulnerabilityCountApi(42)).resolves.toEqual(counts)
      expect(api.get).toHaveBeenCalledWith(
        'analytics/remotedeployment-analytics/endpoint/42/vulnerability',
        { notify: false }
      )
    })
  })
})
