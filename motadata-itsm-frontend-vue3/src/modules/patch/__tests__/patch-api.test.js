import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const { mockSuccessToast, mockErrorToast } = vi.hoisted(() => ({
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
}))

const {
  mockTransformPatchForList,
  mockTransformPatchForDetail,
  mockTransformPatchForServer,
  mockTransformOsApplicationForList,
  mockTransformPatchCommandForList,
  mockTransformPatchAnalyticsTab,
  mockTransformAutoPatchAnalyticsTab,
  mockTransformAutoPatchTestAnalyticsTab,
} = vi.hoisted(() => ({
  mockTransformPatchForList: vi.fn((d) => ({ ...d, list: true })),
  mockTransformPatchForDetail: vi.fn((d) => ({ ...d, detail: true })),
  mockTransformPatchForServer: vi.fn((d) => ({ ...d, forServer: true })),
  mockTransformOsApplicationForList: vi.fn((d) => ({ ...d, osList: true })),
  mockTransformPatchCommandForList: vi.fn((d) => ({ ...d, cmdList: true })),
  mockTransformPatchAnalyticsTab: vi.fn((d) => ({ ...d, analytics: true })),
  mockTransformAutoPatchAnalyticsTab: vi.fn((d) => ({ ...d, autoAnalytics: true })),
  mockTransformAutoPatchTestAnalyticsTab: vi.fn((d) => ({ ...d, autoTestAnalytics: true })),
}))

const { mockBuildFlat, mockBuildName, mockBuildRel } = vi.hoisted(() => ({
  mockBuildFlat: vi.fn((quals) => ({ flat: quals })),
  mockBuildName: vi.fn((name, op) => ({ nameQual: { name, op } })),
  mockBuildRel: vi.fn((field, op, value) => ({ relQual: { field, op, value } })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@ui', () => ({ successToast: mockSuccessToast, errorToast: mockErrorToast }))
vi.mock('@data/patch', () => ({
  transformPatchForList: mockTransformPatchForList,
  transformPatchForDetail: mockTransformPatchForDetail,
  transformPatchForServer: mockTransformPatchForServer,
  transformOsApplicationForList: mockTransformOsApplicationForList,
  transformPatchCommandForList: mockTransformPatchCommandForList,
  transformPatchAnalyticsTab: mockTransformPatchAnalyticsTab,
  transformAutoPatchAnalyticsTab: mockTransformAutoPatchAnalyticsTab,
  transformAutoPatchTestAnalyticsTab: mockTransformAutoPatchTestAnalyticsTab,
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: mockBuildRel,
  buildFlatQualificationStructure: mockBuildFlat,
  buildNameFilterQuery: mockBuildName,
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))
vi.mock('@/constants', () => ({
  default: {
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    ASSET_CONFIGURATION: 'asset_configuration',
  },
}))

import {
  searchPatchApi,
  manualpatchcreateApi,
  manualpatchDeleteApi,
  uploadPatchFileDetailsApi,
  createComputerApi,
  getApi,
  updateApi,
  searchOsApplicationApi,
  searchLinuxOsApplicationApi,
  searchInstallationCommnadApi,
  searchPatchBasedOnComputerApi,
  getLanguageMap,
  downloadPatchApi,
  downloadInstallationApi,
  bulkApprovePatchApi,
  bulkDeclinePatchApi,
  downloadAllPatchApi,
  getPatchAnalyticsApi,
  getAutoPatchDeploymentAnalyticsApi,
  getAutoPatchTestAnalyticsApi,
} from '../patch-api'

describe('patch-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchPatchApi', () => {
    it('POSTs /patch/search/byqual and applies qualifications when filters are present', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      await searchPatchApi({ name: 'foo' }, null, 25, 0, 'name')
      expect(mockApi.post.mock.calls[0][0]).toBe('/patch/search/byqual')
      expect(mockApi.post.mock.calls[0][2].params).toMatchObject({ size: 25, sort_by: 'name' })
      expect(mockBuildName).toHaveBeenCalledWith('foo')
    })

    it('passes through searchCriterias when no filters and criterias provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const criterias = { quals: [], custom: 'thing' }
      await searchPatchApi({}, criterias, 10, 0)
      expect(mockApi.post.mock.calls[0][1].qualDetails).toEqual(criterias)
    })

    it('builds patchActionType qualifications including extra clauses for installed_patches', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'installed_patches' }, null, 10, 0)
      expect(mockBuildRel).toHaveBeenCalledWith(
        'patchUnInstallationSupported',
        'equal',
        true,
        'boolean',
        'db'
      )
      expect(mockBuildRel).toHaveBeenCalledWith(
        'platform',
        'not_in',
        ['mac'],
        'enum',
        'db'
      )
    })

    it('returns transformed items and total', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 7 }], totalCount: 5 })
      const r = await searchPatchApi({ name: 'a' }, null, 10, 0)
      expect(r.total).toBe(5)
      expect(mockTransformPatchForList).toHaveBeenCalled()
    })
  })

  describe('manualpatchcreateApi', () => {
    it('POSTs /manualpatchcreate with transformed payload, then transforms result', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const r = await manualpatchcreateApi({ id: 1, name: 'P' })
      expect(mockApi.post.mock.calls[0][0]).toBe('/manualpatchcreate')
      expect(mockApi.post.mock.calls[0][1]).toMatchObject({ forServer: true })
      expect(r).toMatchObject({ list: true })
    })
  })

  describe('manualpatchDeleteApi', () => {
    it('POSTs /manualpatchcreate/{id}/delete with agentIds payload', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await manualpatchDeleteApi(5, [1, 2, 3])
      expect(mockApi.post.mock.calls[0][0]).toBe('/manualpatchcreate/5/delete')
      expect(mockApi.post.mock.calls[0][1]).toEqual({ endPointIds: [1, 2, 3] })
    })
  })

  describe('uploadPatchFileDetailsApi', () => {
    it('POSTs /manualpatchcreate/{id}/uploadfile with files payload', async () => {
      mockApi.post.mockResolvedValue({})
      await uploadPatchFileDetailsApi(7, [{ url: 'x' }])
      expect(mockApi.post.mock.calls[0][0]).toBe('/manualpatchcreate/7/uploadfile')
      expect(mockApi.post.mock.calls[0][1]).toEqual({ files: [{ url: 'x' }] })
    })
  })

  describe('createComputerApi', () => {
    it('POSTs /manualpatchcreate/{id}/missing with transformed payload', async () => {
      mockApi.post.mockResolvedValue({})
      await createComputerApi(8, { id: 1 })
      expect(mockApi.post.mock.calls[0][0]).toBe('/manualpatchcreate/8/missing')
      expect(mockApi.post.mock.calls[0][1]).toMatchObject({ forServer: true })
    })
  })

  describe('getApi', () => {
    it('GETs /patch/{id} and transforms detail', async () => {
      mockApi.get.mockResolvedValue({ id: 9 })
      await getApi(9)
      expect(mockApi.get).toHaveBeenCalledWith('/patch/9')
      expect(mockTransformPatchForDetail).toHaveBeenCalled()
    })
  })

  describe('updateApi', () => {
    it('PATCHes /patch/{id} with transformed change body', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateApi({ id: 4, name: 'X' })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/patch/4')
      expect(mockApi.patch.mock.calls[0][1]).toMatchObject({ forServer: true })
    })
  })

  describe('searchOsApplicationApi', () => {
    it('POSTs /osapplication/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchOsApplicationApi({}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/osapplication/search/byqual')
    })
  })

  describe('searchLinuxOsApplicationApi', () => {
    it('POSTs {linuxModule}/osapplication/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchLinuxOsApplicationApi({}, null, 10, 0, 'ubuntu')
      expect(mockApi.post.mock.calls[0][0]).toBe('ubuntu/osapplication/search/byqual')
    })
  })

  describe('searchInstallationCommnadApi', () => {
    it('POSTs /{type}/{refId}/installations', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchInstallationCommnadApi(7, 'patch', null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/patch/7/installations')
    })
  })

  describe('searchPatchBasedOnComputerApi', () => {
    it('POSTs /patch/{patchType}/computer/{computerId}/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchBasedOnComputerApi(5, 'missing', {}, null, 10, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/patch/missing/computer/5/search/byqual')
    })
  })

  describe('getLanguageMap', () => {
    it('GETs /patchlanguage/all', async () => {
      mockApi.get.mockResolvedValue({})
      await getLanguageMap()
      expect(mockApi.get).toHaveBeenCalledWith('/patchlanguage/all')
    })
  })

  describe('downloadPatchApi', () => {
    it('POSTs /configurationdownloadstatus/manualdownload/{modelName}', async () => {
      mockApi.post.mockResolvedValue({})
      await downloadPatchApi('patch', { foo: 'bar' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/configurationdownloadstatus/manualdownload/patch',
        { foo: 'bar' }
      )
    })
  })

  describe('downloadInstallationApi', () => {
    it('shows success toast when API returns true', async () => {
      mockApi.post.mockResolvedValue(true)
      await downloadInstallationApi(1, 2)
      expect(mockSuccessToast).toHaveBeenCalled()
      expect(mockErrorToast).not.toHaveBeenCalled()
    })

    it('shows error toast when API returns false', async () => {
      mockApi.post.mockResolvedValue(false)
      await downloadInstallationApi(1, 2)
      expect(mockErrorToast).toHaveBeenCalled()
      expect(mockSuccessToast).not.toHaveBeenCalled()
    })
  })

  describe('bulkApprovePatchApi', () => {
    it('PATCHes /patch/bulkapproval with objectIds and shows success toast', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkApprovePatchApi([1, 2, 3])
      expect(mockApi.patch).toHaveBeenCalledWith('/patch/bulkapproval', { objectIds: [1, 2, 3] })
      expect(mockSuccessToast).toHaveBeenCalled()
    })
  })

  describe('bulkDeclinePatchApi', () => {
    it('PATCHes /patch/{computerId}/bulkdecline with objectIds', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkDeclinePatchApi([1, 2], 5)
      expect(mockApi.patch).toHaveBeenCalledWith('/patch/5/bulkdecline', { objectIds: [1, 2] })
    })

    it('omits computerId segment when not provided', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkDeclinePatchApi([1])
      expect(mockApi.patch.mock.calls[0][0]).toBe('/patch//bulkdecline')
    })
  })

  describe('downloadAllPatchApi', () => {
    it('POSTs patchlist/filedetails/byqual with qualDetails', async () => {
      mockApi.post.mockResolvedValue({})
      await downloadAllPatchApi({ q: 1 })
      expect(mockApi.post).toHaveBeenCalledWith('patchlist/filedetails/byqual', {
        qualDetails: { q: 1 },
      })
    })
  })

  describe('getPatchAnalyticsApi', () => {
    it('GETs analytics endpoint mapped via configType', async () => {
      mockApi.get.mockResolvedValue({})
      await getPatchAnalyticsApi('patch_remote_deployment', 5)
      expect(mockApi.get).toHaveBeenCalledWith(
        'analytics/remotedeployment-analytics/patch/5'
      )
      expect(mockTransformPatchAnalyticsTab).toHaveBeenCalled()
    })
  })

  describe('getAutoPatchDeploymentAnalyticsApi', () => {
    it('GETs auto-patch-deploy-analytics with id and timeFilter', async () => {
      mockApi.get.mockResolvedValue({})
      await getAutoPatchDeploymentAnalyticsApi(7, '7d')
      expect(mockApi.get).toHaveBeenCalledWith(
        'analytics/remotedeployment-analytics/auto-patch-deploy-analytics/7/7d'
      )
    })
  })

  describe('getAutoPatchTestAnalyticsApi', () => {
    it('GETs patch-test-analytics with id and timeFilter', async () => {
      mockApi.get.mockResolvedValue({})
      await getAutoPatchTestAnalyticsApi(3, '24h')
      expect(mockApi.get).toHaveBeenCalledWith(
        '/analytics/remotedeployment-analytics/patch-test-analytics/3/24h'
      )
    })
  })
})
