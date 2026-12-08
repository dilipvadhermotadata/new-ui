import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- hoisted mocks ---
const {
  mockApi,
  mockSuccessToast,
  mockErrorToast,
  mockTransformPatchForList,
  mockTransformPatchForDetail,
  mockTransformPatchForServer,
  mockTransformOsApplicationForList,
  mockTransformPatchCommandForList,
  mockTransformPatchAnalyticsTab,
  mockTransformAutoPatchAnalyticsTab,
  mockTransformAutoPatchTestAnalyticsTab,
  mockTransformAutoPatchForList,
  mockTransformAutoPatchForServer,
  mockTransformAutoTestDeployment,
  mockTransformAutoPatchDeploymentList,
  mockTransformAutoPatchDeploymentForServer,
  mockBuildRelational,
  mockBuildFlat,
  mockBuildNameFilter,
} = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  mockSuccessToast: vi.fn(),
  mockErrorToast: vi.fn(),
  mockTransformPatchForList: vi.fn((d) => ({ ...d, _transformed: 'list' })),
  mockTransformPatchForDetail: vi.fn((d) => ({ ...d, _transformed: 'detail' })),
  mockTransformPatchForServer: vi.fn((d) => ({ ...d, _transformed: 'server' })),
  mockTransformOsApplicationForList: vi.fn((d) => ({
    ...d,
    _transformed: 'osApp',
  })),
  mockTransformPatchCommandForList: vi.fn((d) => ({
    ...d,
    _transformed: 'command',
  })),
  mockTransformPatchAnalyticsTab: vi.fn((d) => ({
    ...d,
    _transformed: 'analytics',
  })),
  mockTransformAutoPatchAnalyticsTab: vi.fn((d) => ({
    ...d,
    _transformed: 'autoPatchAnalytics',
  })),
  mockTransformAutoPatchTestAnalyticsTab: vi.fn((d) => ({
    ...d,
    _transformed: 'autoPatchTestAnalytics',
  })),
  mockTransformAutoPatchForList: vi.fn((d) => ({
    ...d,
    _transformed: 'autoPatch',
  })),
  mockTransformAutoPatchForServer: vi.fn((d) => ({
    ...d,
    _transformed: 'autoPatchServer',
  })),
  mockTransformAutoTestDeployment: vi.fn((d) => ({
    ...d,
    _transformed: 'autoTestDeploy',
  })),
  mockTransformAutoPatchDeploymentList: vi.fn((d) => ({
    ...d,
    _transformed: 'autoPatchDeployList',
  })),
  mockTransformAutoPatchDeploymentForServer: vi.fn((d) => ({
    ...d,
    _transformed: 'autoPatchDeployServer',
  })),
  mockBuildRelational: vi.fn((...args) => ({ type: 'relational', args })),
  mockBuildFlat: vi.fn((arr) => ({
    type: 'FlatQualificationRest',
    quals: arr,
  })),
  mockBuildNameFilter: vi.fn((name, op) => ({
    type: 'nameFilter',
    name,
    op,
  })),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@ui', () => ({
  successToast: mockSuccessToast,
  errorToast: mockErrorToast,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, opts) => key,
  getRootPluaralTranslator: () => (key) => key,
}))
vi.mock('@constants', () => ({
  default: {
    PATCH: 'patch',
    WINDOWS_PATCH: 'windows_patch',
    LINUX_PATCH: 'linux_patch',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    ASSET_CONFIGURATION: 'asset_configuration',
  },
}))
vi.mock('@/constants', () => ({
  default: {
    PATCH: 'patch',
    WINDOWS_PATCH: 'windows_patch',
    LINUX_PATCH: 'linux_patch',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    ASSET_CONFIGURATION: 'asset_configuration',
  },
}))
vi.mock('@data/patch', () => ({
  transformPatchForList: mockTransformPatchForList,
  transformPatchForDetail: mockTransformPatchForDetail,
  transformPatchForServer: mockTransformPatchForServer,
  transformOsApplicationForList: mockTransformOsApplicationForList,
  transformPatchCommandForList: mockTransformPatchCommandForList,
  transformPatchAnalyticsTab: mockTransformPatchAnalyticsTab,
  transformAutoPatchAnalyticsTab: mockTransformAutoPatchAnalyticsTab,
  transformAutoPatchTestAnalyticsTab: mockTransformAutoPatchTestAnalyticsTab,
  transformAutoPatchForList: mockTransformAutoPatchForList,
  transformAutoPatchForServer: mockTransformAutoPatchForServer,
  transformAutoTestDeployment: mockTransformAutoTestDeployment,
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: mockBuildRelational,
  buildFlatQualificationStructure: mockBuildFlat,
  buildNameFilterQuery: mockBuildNameFilter,
}))
vi.mock('@data/automatic-patch-deployment', () => ({
  transformAutoPatchDeploymentList: mockTransformAutoPatchDeploymentList,
  transformAutoPatchDeploymentForServer: mockTransformAutoPatchDeploymentForServer,
}))
vi.mock('../patch-routes', () => ({
  default: [
    {
      path: '/patch',
      component: {},
      meta: { moduleName: 'patch' },
      children: [
        { path: '', name: 'patch', component: {} },
        { path: 'create', name: 'patch.create', component: {} },
        { path: 'auto-patch-test', name: 'patch.auto-patch-test', component: {} },
        {
          path: 'automatic-patch-deployment',
          name: 'patch.automatic-patch-deployment',
          component: {},
        },
        { path: ':id', name: 'patch.view', component: {} },
      ],
    },
  ],
}))

// --- Imports (after all vi.mock calls) ---
import config from '../config'
import PatchModule from '../patch'
import {
  patchCategoryOptions,
  patchSeverityOptions,
  commandStateOptions,
  patchApprovalStatusOptions,
  patchDownloadStatusOptions,
  patchTestStatusOptions,
  testStatusOptions,
  rebootBehaviourOptions,
  manualPatchplatform,
  patchSourceOptions,
  patchStatusOptions,
  patchUploadStatusOptions,
  patchArchitectureOptions,
  patchTypeOptions,
} from '../helpers/options-map'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import {
  searchPatchApi,
  manualpatchcreateApi,
  manualpatchDeleteApi,
  uploadPatchFileDetailsApi,
  createComputerApi,
  getApi as getPatchApi,
  updateApi as updatePatchApi,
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
import {
  getApi as autoTestGetApi,
  deleteApi as autoTestDeleteApi,
  updateApi as autoTestUpdateApi,
  toggleEnableApi as autoTestToggleApi,
  createApi as autoTestCreateApi,
  getAutoPatchDeploymentsApi,
  markDeploymentAsFailedApi,
} from '../api/auto-test-patch-api'
import {
  transformSuperseded,
  getSupersededApi,
  getSupersededByApi,
} from '../api/superseded-api'
import {
  getAutomaticPatchDeploymentsApi,
  createAutomaticPatchDeploymentApi,
  updateAutomaticPatchDeploymentApi,
  deleteAutomaticPatchDeploymentApi,
  getAutomaticPatchDeploymentApi,
  toggleEnablePatchDeploymentApi,
} from '../api/automatic-patch-deployment-api'

// ====================================================================
// 1. config.js
// ====================================================================
describe('patch/config.js', () => {
  it('exports correct name', () => {
    expect(config.name).toBe('patch')
  })

  it('exports correct translationKey', () => {
    expect(config.translationKey).toBe('patch-module')
  })

  it('exports correct routePrefix', () => {
    expect(config.routePrefix).toBe('patch')
  })

  it('exports correct routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('patch')
  })

  it('exports directRoutesAvailable as true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })
})

// ====================================================================
// 2. patch.js (PatchModule class)
// ====================================================================
describe('PatchModule', () => {
  let mod

  beforeEach(() => {
    mod = new PatchModule()
  })

  it('is a class that can be instantiated', () => {
    expect(mod).toBeInstanceOf(PatchModule)
  })

  it('getName() returns "patch"', () => {
    expect(mod.getName()).toBe('patch')
  })

  it('getRoutePrefix() returns "patch"', () => {
    expect(mod.getRoutePrefix()).toBe('patch')
  })

  it('getRouteNamePrefix() returns "patch"', () => {
    expect(mod.getRouteNamePrefix()).toBe('patch')
  })

  it('getTranslationKey() returns "patch-module"', () => {
    expect(mod.getTranslationKey()).toBe('patch-module')
  })

  it('getConfig() returns the config object', () => {
    const c = mod.getConfig()
    expect(c.name).toBe('patch')
    expect(c.routePrefix).toBe('patch')
    expect(c.translationKey).toBe('patch-module')
    expect(c.directRoutesAvailable).toBe(true)
  })

  it('getRoutes() returns array of routes', () => {
    const routes = mod.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
  })

  it('getRoutes() contains the parent patch route', () => {
    const routes = mod.getRoutes()
    expect(routes[0].path).toBe('/patch')
    expect(routes[0].meta.moduleName).toBe('patch')
  })

  it('getRoute() builds route name with prefix', () => {
    const route = mod.getRoute('view')
    expect(route.name).toBe('patch.view')
  })

  it('getRoute() without routeName returns just prefix', () => {
    const route = mod.getRoute('')
    expect(route.name).toBe('patch')
  })

  it('getRoute() passes through additional route args', () => {
    const route = mod.getRoute('view', { params: { id: 42 } })
    expect(route).toEqual({
      name: 'patch.view',
      params: { id: 42 },
    })
  })

  it('getDependentTranslationKeys() returns config value', () => {
    expect(mod.getDependentTranslationKeys()).toBe(
      config.dependentTranslationKeys
    )
  })

  it('isMergeDependentTranslationKeys() returns config value', () => {
    expect(mod.isMergeDependentTranslationKeys()).toBe(
      config.mergeDependentTranslationKeys
    )
  })
})

// ====================================================================
// 3. helpers/options-map.js
// ====================================================================
describe('helpers/options-map.js', () => {
  describe('patchCategoryOptions', () => {
    it('returns 9 items', () => {
      expect(patchCategoryOptions()).toHaveLength(9)
    })

    it('each item has key, value, and text', () => {
      patchCategoryOptions().forEach((item) => {
        expect(item).toHaveProperty('key')
        expect(item).toHaveProperty('value')
        expect(item).toHaveProperty('text')
      })
    })

    it('includes known categories', () => {
      const keys = patchCategoryOptions().map((o) => o.key)
      expect(keys).toContain('tools')
      expect(keys).toContain('security_updates')
      expect(keys).toContain('hotfix')
      expect(keys).toContain('critical_updates')
    })
  })

  describe('patchSeverityOptions', () => {
    it('returns 5 items', () => {
      expect(patchSeverityOptions()).toHaveLength(5)
    })

    it('each item has key, value, text, and color', () => {
      patchSeverityOptions().forEach((item) => {
        expect(item).toHaveProperty('key')
        expect(item).toHaveProperty('value')
        expect(item).toHaveProperty('text')
        expect(item).toHaveProperty('color')
      })
    })

    it('includes critical with correct color', () => {
      const critical = patchSeverityOptions().find((o) => o.key === 'critical')
      expect(critical).toBeDefined()
      expect(critical.color).toBe('#ff3636')
    })
  })

  describe('commandStateOptions', () => {
    it('returns 12 items', () => {
      expect(commandStateOptions()).toHaveLength(12)
    })

    it('includes known states', () => {
      const keys = commandStateOptions().map((o) => o.key)
      expect(keys).toContain('yet_to_receive')
      expect(keys).toContain('in_progress')
      expect(keys).toContain('success')
      expect(keys).toContain('failed')
      expect(keys).toContain('resolving_dependency')
      expect(keys).toContain('downloading')
      expect(keys).toContain('download_success')
    })
  })

  describe('patchApprovalStatusOptions', () => {
    it('returns 3 items', () => {
      expect(patchApprovalStatusOptions()).toHaveLength(3)
    })

    it('includes not_approved, approved, declined', () => {
      const keys = patchApprovalStatusOptions().map((o) => o.key)
      expect(keys).toEqual(['not_approved', 'approved', 'declined'])
    })

    it('each item has color', () => {
      patchApprovalStatusOptions().forEach((item) => {
        expect(item).toHaveProperty('color')
      })
    })
  })

  describe('patchDownloadStatusOptions', () => {
    it('returns 5 items', () => {
      expect(patchDownloadStatusOptions()).toHaveLength(5)
    })

    it('includes known download statuses', () => {
      const keys = patchDownloadStatusOptions().map((o) => o.key)
      expect(keys).toContain('pending')
      expect(keys).toContain('pending_on_dmz')
      expect(keys).toContain('in_progress')
      expect(keys).toContain('success')
      expect(keys).toContain('failed')
    })
  })

  describe('patchTestStatusOptions', () => {
    it('returns 4 items', () => {
      expect(patchTestStatusOptions()).toHaveLength(4)
    })

    it('includes known test statuses', () => {
      const keys = patchTestStatusOptions().map((o) => o.key)
      expect(keys).toEqual([
        'not_tested',
        'in_testing',
        'test_success',
        'test_failed',
      ])
    })
  })

  describe('testStatusOptions', () => {
    it('returns 4 items', () => {
      expect(testStatusOptions()).toHaveLength(4)
    })

    it('includes pending, under_observation, success, failed', () => {
      const keys = testStatusOptions().map((o) => o.key)
      expect(keys).toEqual([
        'pending',
        'under_observation',
        'success',
        'failed',
      ])
    })
  })

  describe('rebootBehaviourOptions', () => {
    it('returns 3 items', () => {
      expect(rebootBehaviourOptions()).toHaveLength(3)
    })

    it('each item has singleValueSelection set to true', () => {
      rebootBehaviourOptions().forEach((item) => {
        expect(item.singleValueSelection).toBe(true)
      })
    })

    it('includes yes, no, may_be', () => {
      const keys = rebootBehaviourOptions().map((o) => o.key)
      expect(keys).toEqual(['yes', 'no', 'may_be'])
    })
  })

  describe('manualPatchplatform', () => {
    it('returns 1 item', () => {
      expect(manualPatchplatform()).toHaveLength(1)
    })

    it('has Windows as the item', () => {
      expect(manualPatchplatform()[0]).toEqual({
        text: 'Windows',
        key: 'windows',
      })
    })
  })

  describe('patchSourceOptions', () => {
    it('returns 2 items', () => {
      expect(patchSourceOptions()).toHaveLength(2)
    })

    it('includes patch_scanning and manual', () => {
      const keys = patchSourceOptions().map((o) => o.key)
      expect(keys).toEqual(['patch_scanning', 'manual'])
    })
  })

  describe('patchStatusOptions', () => {
    it('returns 2 items', () => {
      expect(patchStatusOptions()).toHaveLength(2)
    })

    it('includes draft and published', () => {
      const keys = patchStatusOptions().map((o) => o.key)
      expect(keys).toEqual(['draft', 'published'])
    })
  })

  describe('patchUploadStatusOptions', () => {
    it('returns 2 items', () => {
      expect(patchUploadStatusOptions()).toHaveLength(2)
    })

    it('includes yet_to_upload and success', () => {
      const keys = patchUploadStatusOptions().map((o) => o.key)
      expect(keys).toEqual(['yet_to_upload', 'success'])
    })
  })

  describe('patchArchitectureOptions', () => {
    it('returns 2 items', () => {
      expect(patchArchitectureOptions()).toHaveLength(2)
    })

    it('includes bit_32 and bit_64', () => {
      const keys = patchArchitectureOptions().map((o) => o.key)
      expect(keys).toEqual(['bit_32', 'bit_64'])
    })
  })

  describe('patchTypeOptions', () => {
    it('returns 2 items', () => {
      expect(patchTypeOptions()).toHaveLength(2)
    })

    it('includes os_patch and third_party', () => {
      const keys = patchTypeOptions().map((o) => o.key)
      expect(keys).toEqual(['os_patch', 'third_party'])
    })
  })
})

// ====================================================================
// 4. helpers/table-columns.js
// ====================================================================
describe('helpers/table-columns.js', () => {
  describe('getAvailableColumnsForTable', () => {
    it('returns a frozen array for "patch" module', () => {
      const columns = getAvailableColumnsForTable('patch')
      expect(Object.isFrozen(columns)).toBe(true)
    })

    it('returns an array of columns', () => {
      const columns = getAvailableColumnsForTable('patch')
      expect(Array.isArray(columns)).toBe(true)
      expect(columns.length).toBeGreaterThan(0)
    })

    it('each column has required properties', () => {
      const columns = getAvailableColumnsForTable('patch')
      columns.forEach((col) => {
        expect(col).toHaveProperty('name')
        expect(col).toHaveProperty('key')
        expect(col).toHaveProperty('default')
        expect(col).toHaveProperty('order')
        expect(col).toHaveProperty('width')
        expect(col).toHaveProperty('minWidth')
      })
    })

    it('includes known column keys', () => {
      const columns = getAvailableColumnsForTable('patch')
      const keys = columns.map((c) => c.key)
      expect(keys).toContain('name')
      expect(keys).toContain('title')
      expect(keys).toContain('category')
      expect(keys).toContain('severity')
      expect(keys).toContain('releaseDate')
      expect(keys).toContain('patchApprovalStatus')
      expect(keys).toContain('downloadStatus')
      expect(keys).toContain('uuid')
    })

    it('name and title columns are disabled (non-removable)', () => {
      const columns = getAvailableColumnsForTable('patch')
      const nameCol = columns.find((c) => c.key === 'name')
      const titleCol = columns.find((c) => c.key === 'title')
      expect(nameCol.disabled).toBe(true)
      expect(titleCol.disabled).toBe(true)
    })

    it('name column is sortable', () => {
      const columns = getAvailableColumnsForTable('patch')
      const nameCol = columns.find((c) => c.key === 'name')
      expect(nameCol.sortable).toBe(true)
    })

    it('returns empty array for unknown module name', () => {
      const columns = getAvailableColumnsForTable('nonexistent_module')
      expect(columns).toHaveLength(0)
    })
  })
})

// ====================================================================
// 5. patch-api.js
// ====================================================================
describe('patch-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // --- searchPatchApi ---
  describe('searchPatchApi', () => {
    it('calls api.post to /patch/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({}, null, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/patch/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('returns items and total from response', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await searchPatchApi({}, null, 10, 0)
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('transforms each item with transformPatchForList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      await searchPatchApi({}, null, 10, 0)
      expect(mockTransformPatchForList).toHaveBeenCalledWith(
        { id: 1 },
        0,
        expect.any(Array)
      )
    })

    it('returns empty items if objectList is null', async () => {
      mockApi.post.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await searchPatchApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({}, null, undefined, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/patch/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })

    it('includes sort_by when sortedColumn is provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({}, null, 10, 0, 'name')
      expect(mockApi.post).toHaveBeenCalledWith(
        '/patch/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name' }),
        })
      )
    })

    it('builds qualifications from filters with name', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ name: 'test' }, null, 10, 0)
      expect(mockBuildNameFilter).toHaveBeenCalledWith('test')
    })

    it('builds qualifications from filters with ids', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ ids: [1, 2] }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'id',
        'in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('builds qualifications from filters with selectedName', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ selectedName: ['patch1', 'patch2'] }, null, 10, 0)
      expect(mockBuildNameFilter).toHaveBeenCalledWith(['patch1', 'patch2'], 'in')
    })

    it('does not build selectedName qual when selectedName is empty', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ selectedName: [] }, null, 10, 0)
      expect(mockBuildNameFilter).not.toHaveBeenCalled()
    })

    it('builds qualifications from filters with platform', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ platform: 'windows' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'platform',
        'in',
        ['windows'],
        'enum',
        'db'
      )
    })

    it('builds qualifications from filters with patchType', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchType: 'os_patch' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'patchType',
        'in',
        ['os_patch'],
        'enum',
        'db'
      )
    })

    it('builds qualifications from filters with productType', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ productType: 'os' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'productType',
        'in',
        ['os'],
        'enum',
        'db'
      )
    })

    it('builds qualifications from filters with excludedIds', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ excludedIds: [5, 10] }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'id',
        'not_in',
        [5, 10],
        'long',
        'db'
      )
    })

    it('builds patchActionType qualification with patchTypeQual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'missing_patches' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'missing_patches',
        'equal',
        0,
        'long',
        'variable'
      )
    })

    it('adds patchApprovalStatus not_in declined for missing_patches', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'missing_patches' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'patchApprovalStatus',
        'not_in',
        ['declined'],
        'enum',
        'db'
      )
    })

    it('adds patchUnInstallationSupported for installed_patches', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'installed_patches' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'patchUnInstallationSupported',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('adds patchApprovalStatus not_in declined for installed_patches', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'installed_patches' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'patchApprovalStatus',
        'not_in',
        ['declined'],
        'enum',
        'db'
      )
    })

    it('adds platform not_in mac for installed_patches', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'installed_patches' }, null, 10, 0)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'platform',
        'not_in',
        ['mac'],
        'enum',
        'db'
      )
    })

    it('does not add patchUnInstallationSupported for non-installed_patches patchActionType', async () => {
      mockBuildRelational.mockClear()
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ patchActionType: 'available_patches' }, null, 10, 0)
      const calls = mockBuildRelational.mock.calls
      const hasUninstallCall = calls.some(c => c[0] === 'patchUnInstallationSupported')
      expect(hasUninstallCall).toBe(false)
    })

    it('merges searchCriterias quals with filter quals', async () => {
      const existingQual = { type: 'existing' }
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchApi({ name: 'test' }, { quals: [existingQual] }, 10, 0)
      expect(mockBuildNameFilter).toHaveBeenCalledWith('test')
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('passes searchCriterias directly when no filters and no qualDetails', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const criteria = { quals: [] }
      await searchPatchApi({}, criteria, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/patch/search/byqual',
        expect.objectContaining({ qualDetails: criteria }),
        expect.any(Object)
      )
    })
  })

  // --- manualpatchcreateApi ---
  describe('manualpatchcreateApi', () => {
    it('calls api.post to /manualpatchcreate', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await manualpatchcreateApi({ title: 'test' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/manualpatchcreate',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms data with transformPatchForServer', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await manualpatchcreateApi({ title: 'test' })
      expect(mockTransformPatchForServer).toHaveBeenCalledWith({
        title: 'test',
      })
    })

    it('transforms result with transformPatchForList', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const result = await manualpatchcreateApi({ title: 'test' })
      expect(mockTransformPatchForList).toHaveBeenCalled()
      expect(result._transformed).toBe('list')
    })
  })

  // --- manualpatchDeleteApi ---
  describe('manualpatchDeleteApi', () => {
    it('calls api.post to /manualpatchcreate/{id}/delete', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await manualpatchDeleteApi(5, [10, 20])
      expect(mockApi.post).toHaveBeenCalledWith(
        '/manualpatchcreate/5/delete',
        { endPointIds: [10, 20] },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- uploadPatchFileDetailsApi ---
  describe('uploadPatchFileDetailsApi', () => {
    it('calls api.post to /manualpatchcreate/{id}/uploadfile', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await uploadPatchFileDetailsApi(5, ['file1'])
      expect(mockApi.post).toHaveBeenCalledWith(
        '/manualpatchcreate/5/uploadfile',
        { files: ['file1'] },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- createComputerApi ---
  describe('createComputerApi', () => {
    it('calls api.post to /manualpatchcreate/{id}/missing', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await createComputerApi(5, { agentId: 10 })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/manualpatchcreate/5/missing',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms result with transformPatchForDetail', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const result = await createComputerApi(5, { agentId: 10 })
      expect(mockTransformPatchForDetail).toHaveBeenCalled()
      expect(result._transformed).toBe('detail')
    })
  })

  // --- getApi ---
  describe('getApi (patch)', () => {
    it('calls api.get with /patch/{id}', async () => {
      mockApi.get.mockResolvedValue({ id: 42 })
      await getPatchApi(42)
      expect(mockApi.get).toHaveBeenCalledWith('/patch/42')
    })

    it('transforms result with transformPatchForDetail', async () => {
      mockApi.get.mockResolvedValue({ id: 42 })
      const result = await getPatchApi(42)
      expect(mockTransformPatchForDetail).toHaveBeenCalled()
      expect(result._transformed).toBe('detail')
    })
  })

  // --- updateApi ---
  describe('updateApi (patch)', () => {
    it('calls api.patch with /patch/{id}', async () => {
      mockApi.patch.mockResolvedValue({ id: 10 })
      await updatePatchApi({ id: 10, title: 'updated' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/patch/10',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms data with transformPatchForServer (excluding id)', async () => {
      mockApi.patch.mockResolvedValue({ id: 10 })
      await updatePatchApi({ id: 10, title: 'updated' })
      expect(mockTransformPatchForServer).toHaveBeenCalledWith({
        title: 'updated',
      })
    })

    it('transforms result with transformPatchForDetail', async () => {
      mockApi.patch.mockResolvedValue({ id: 10 })
      const result = await updatePatchApi({ id: 10, title: 'updated' })
      expect(result._transformed).toBe('detail')
    })
  })

  // --- searchOsApplicationApi ---
  describe('searchOsApplicationApi', () => {
    it('calls api.post to /osapplication/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchOsApplicationApi({}, null, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/osapplication/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('transforms items with transformOsApplicationForList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchOsApplicationApi({}, null, 10, 0)
      expect(mockTransformOsApplicationForList).toHaveBeenCalled()
      expect(result.items[0]._transformed).toBe('osApp')
    })

    it('returns empty items if objectList is null', async () => {
      mockApi.post.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await searchOsApplicationApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })

    it('passes additionalParams to request params', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchOsApplicationApi({}, null, 10, 0, null, { platform: 'win' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/osapplication/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ platform: 'win' }),
        })
      )
    })
  })

  // --- searchLinuxOsApplicationApi ---
  describe('searchLinuxOsApplicationApi', () => {
    it('calls api.post to /{linuxModule}/osapplication/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchLinuxOsApplicationApi({}, null, 10, 0, 'linux_patch')
      expect(mockApi.post).toHaveBeenCalledWith(
        'linux_patch/osapplication/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('transforms items with transformOsApplicationForList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchLinuxOsApplicationApi(
        {},
        null,
        10,
        0,
        'linux_patch'
      )
      expect(result.items[0]._transformed).toBe('osApp')
    })
  })

  // --- searchInstallationCommnadApi ---
  describe('searchInstallationCommnadApi', () => {
    it('calls api.post to /{type}/{refId}/installations', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchInstallationCommnadApi(5, 'patch', null, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/patch/5/installations',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('transforms items with transformPatchCommandForList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchInstallationCommnadApi(
        5,
        'patch',
        null,
        10,
        0
      )
      expect(result.items[0]._transformed).toBe('command')
    })
  })

  // --- searchPatchBasedOnComputerApi ---
  describe('searchPatchBasedOnComputerApi', () => {
    it('calls api.post to /patch/{patchType}/computer/{computerId}/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchPatchBasedOnComputerApi(100, 'missing', {}, null, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/patch/missing/computer/100/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('transforms items with transformPatchForList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchPatchBasedOnComputerApi(
        100,
        'missing',
        {},
        null,
        10,
        0
      )
      expect(result.items[0]._transformed).toBe('list')
    })
  })

  // --- getLanguageMap ---
  describe('getLanguageMap', () => {
    it('calls api.get to /patchlanguage/all', () => {
      mockApi.get.mockResolvedValue({})
      getLanguageMap()
      expect(mockApi.get).toHaveBeenCalledWith('/patchlanguage/all')
    })
  })

  // --- downloadPatchApi ---
  describe('downloadPatchApi', () => {
    it('calls api.post to /configurationdownloadstatus/manualdownload/{modelName}', () => {
      mockApi.post.mockResolvedValue({})
      downloadPatchApi('patchModel', { ids: [1] })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/configurationdownloadstatus/manualdownload/patchModel',
        { ids: [1] }
      )
    })
  })

  // --- downloadInstallationApi ---
  describe('downloadInstallationApi', () => {
    it('calls api.post for retry download', async () => {
      mockApi.post.mockResolvedValue(true)
      await downloadInstallationApi(5, 10)
      expect(mockApi.post).toHaveBeenCalledWith(
        'configurationdownloadstatus/5/10/faileddownload/retry'
      )
    })

    it('calls successToast when result is true', async () => {
      mockApi.post.mockResolvedValue(true)
      await downloadInstallationApi(5, 10)
      expect(mockSuccessToast).toHaveBeenCalled()
    })

    it('calls errorToast when result is not true', async () => {
      mockApi.post.mockResolvedValue(false)
      await downloadInstallationApi(5, 10)
      expect(mockErrorToast).toHaveBeenCalled()
    })
  })

  // --- bulkApprovePatchApi ---
  describe('bulkApprovePatchApi', () => {
    it('calls api.patch to /patch/bulkapproval with objectIds', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkApprovePatchApi([1, 2, 3])
      expect(mockApi.patch).toHaveBeenCalledWith('/patch/bulkapproval', {
        objectIds: [1, 2, 3],
      })
    })

    it('calls successToast on success', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkApprovePatchApi([1])
      expect(mockSuccessToast).toHaveBeenCalled()
    })

    it('uses singular message for single id', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkApprovePatchApi([1])
      expect(mockSuccessToast).toHaveBeenCalledWith(
        expect.stringContaining('updated_successfully')
      )
    })

    it('uses plural message for multiple ids', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkApprovePatchApi([1, 2])
      expect(mockSuccessToast).toHaveBeenCalledWith(
        expect.stringContaining('updated_successfully_multiple')
      )
    })
  })

  // --- bulkDeclinePatchApi ---
  describe('bulkDeclinePatchApi', () => {
    it('calls api.patch to /patch/{computerId}/bulkdecline with objectIds', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkDeclinePatchApi([1, 2], 100)
      expect(mockApi.patch).toHaveBeenCalledWith('/patch/100/bulkdecline', {
        objectIds: [1, 2],
      })
    })

    it('handles missing computerId gracefully', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkDeclinePatchApi([1])
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/patch//bulkdecline',
        expect.any(Object)
      )
    })

    it('calls successToast on success', async () => {
      mockApi.patch.mockResolvedValue({})
      await bulkDeclinePatchApi([1], 100)
      expect(mockSuccessToast).toHaveBeenCalled()
    })
  })

  // --- downloadAllPatchApi ---
  describe('downloadAllPatchApi', () => {
    it('calls api.post to patchlist/filedetails/byqual', () => {
      mockApi.post.mockResolvedValue({})
      downloadAllPatchApi({ quals: [] })
      expect(mockApi.post).toHaveBeenCalledWith('patchlist/filedetails/byqual', {
        qualDetails: { quals: [] },
      })
    })
  })

  // --- getPatchAnalyticsApi ---
  describe('getPatchAnalyticsApi', () => {
    it('calls api.get with correct analytics endpoint for patch_remote_deployment', async () => {
      mockApi.get.mockResolvedValue({ data: 'analytics' })
      await getPatchAnalyticsApi('patch_remote_deployment', 42)
      expect(mockApi.get).toHaveBeenCalledWith(
        'analytics/remotedeployment-analytics/patch/42'
      )
    })

    it('transforms result with transformPatchAnalyticsTab', async () => {
      mockApi.get.mockResolvedValue({ data: 'analytics' })
      const result = await getPatchAnalyticsApi('patch_remote_deployment', 42)
      expect(mockTransformPatchAnalyticsTab).toHaveBeenCalled()
      expect(result._transformed).toBe('analytics')
    })

    it('maps packages_remote_deployment to packages configType', async () => {
      mockApi.get.mockResolvedValue({})
      await getPatchAnalyticsApi('packages_remote_deployment', 1)
      expect(mockApi.get).toHaveBeenCalledWith(
        'analytics/remotedeployment-analytics/packages/1'
      )
    })
  })

  // --- getAutoPatchDeploymentAnalyticsApi ---
  describe('getAutoPatchDeploymentAnalyticsApi', () => {
    it('calls api.get with correct endpoint', async () => {
      mockApi.get.mockResolvedValue({})
      await getAutoPatchDeploymentAnalyticsApi(5, 'weekly')
      expect(mockApi.get).toHaveBeenCalledWith(
        'analytics/remotedeployment-analytics/auto-patch-deploy-analytics/5/weekly'
      )
    })

    it('transforms result with transformAutoPatchAnalyticsTab', async () => {
      mockApi.get.mockResolvedValue({ data: 'auto' })
      const result = await getAutoPatchDeploymentAnalyticsApi(5, 'weekly')
      expect(mockTransformAutoPatchAnalyticsTab).toHaveBeenCalled()
      expect(result._transformed).toBe('autoPatchAnalytics')
    })
  })

  // --- getAutoPatchTestAnalyticsApi ---
  describe('getAutoPatchTestAnalyticsApi', () => {
    it('calls api.get with correct endpoint', async () => {
      mockApi.get.mockResolvedValue({})
      await getAutoPatchTestAnalyticsApi(7, 'monthly')
      expect(mockApi.get).toHaveBeenCalledWith(
        '/analytics/remotedeployment-analytics/patch-test-analytics/7/monthly'
      )
    })

    it('transforms result with transformAutoPatchTestAnalyticsTab', async () => {
      mockApi.get.mockResolvedValue({ data: 'test' })
      const result = await getAutoPatchTestAnalyticsApi(7, 'monthly')
      expect(mockTransformAutoPatchTestAnalyticsTab).toHaveBeenCalled()
      expect(result._transformed).toBe('autoPatchTestAnalytics')
    })
  })
})

// ====================================================================
// 6. api/auto-test-patch-api.js
// ====================================================================
describe('api/auto-test-patch-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // --- getApi ---
  describe('getApi', () => {
    it('calls api.post to /autopatchtest/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await autoTestGetApi(10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
          notify: false,
        })
      )
    })

    it('returns items and total', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await autoTestGetApi(10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('transforms items with transformAutoPatchForList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await autoTestGetApi(10, 0)
      expect(mockTransformAutoPatchForList).toHaveBeenCalled()
      expect(result.items[0]._transformed).toBe('autoPatch')
    })

    it('returns empty items if objectList is null', async () => {
      mockApi.post.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await autoTestGetApi(10, 0)
      expect(result.items).toEqual([])
    })

    it('defaults to size 1000 and offset 0 when not provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await autoTestGetApi()
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })
  })

  // --- deleteApi ---
  describe('deleteApi', () => {
    it('calls api.delete to /autopatchtest/{id}', () => {
      mockApi.delete.mockResolvedValue({})
      autoTestDeleteApi({ id: 5 })
      expect(mockApi.delete).toHaveBeenCalledWith(
        '/autopatchtest/5',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- updateApi ---
  describe('updateApi', () => {
    it('calls api.patch to /autopatchtest/{id}', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await autoTestUpdateApi({ id: 5, name: 'updated' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/autopatchtest/5',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms data with transformAutoPatchForServer', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await autoTestUpdateApi({ id: 5, name: 'updated' })
      expect(mockTransformAutoPatchForServer).toHaveBeenCalledWith({
        id: 5,
        name: 'updated',
      })
    })

    it('transforms result with transformAutoPatchForList', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      const result = await autoTestUpdateApi({ id: 5 })
      expect(result._transformed).toBe('autoPatch')
    })
  })

  // --- toggleEnableApi ---
  describe('toggleEnableApi', () => {
    it('calls api.patch to /autopatchtest/{id} with toggle data', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await autoTestToggleApi(5, { enabled: true })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/autopatchtest/5',
        { enabled: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms result with transformAutoPatchForList', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      const result = await autoTestToggleApi(5, { enabled: true })
      expect(result._transformed).toBe('autoPatch')
    })
  })

  // --- createApi ---
  describe('createApi', () => {
    it('calls api.post to /autopatchtest', async () => {
      mockApi.post.mockResolvedValue({ id: 10 })
      await autoTestCreateApi({ name: 'new test' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms data with transformAutoPatchForServer', async () => {
      mockApi.post.mockResolvedValue({ id: 10 })
      await autoTestCreateApi({ name: 'new test' })
      expect(mockTransformAutoPatchForServer).toHaveBeenCalledWith({
        name: 'new test',
      })
    })

    it('transforms result with transformAutoPatchForList', async () => {
      mockApi.post.mockResolvedValue({ id: 10 })
      const result = await autoTestCreateApi({ name: 'new test' })
      expect(result._transformed).toBe('autoPatch')
    })
  })

  // --- getAutoPatchDeploymentsApi ---
  describe('getAutoPatchDeploymentsApi', () => {
    it('calls api.post to /autopatchtest/{id}/deployments', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi(null, 10, 0, 5)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/5/deployments',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
          notify: false,
        })
      )
    })

    it('returns items and total', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAutoPatchDeploymentsApi(null, 10, 0, 5)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('transforms items with transformAutoTestDeployment', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAutoPatchDeploymentsApi(null, 10, 0, 5)
      expect(result.items[0]._transformed).toBe('autoTestDeploy')
    })

    it('builds qualifications when filters are provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi({ name: 'test' }, 10, 0, 5)
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'name',
        'contains',
        'test',
        'string',
        'db'
      )
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('builds pending filter qualification', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi(
        { pending: ['pending'] },
        10,
        0,
        5
      )
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'testStatus',
        'in',
        ['pending'],
        'enum',
        'db'
      )
    })

    it('builds completed filter qualification', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi(
        { completed: ['success'] },
        10,
        0,
        5
      )
      expect(mockBuildRelational).toHaveBeenCalledWith(
        'testStatus',
        'in',
        ['success'],
        'enum',
        'db'
      )
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutoPatchDeploymentsApi(null, undefined, 0, 5)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchtest/5/deployments',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })
  })

  // --- markDeploymentAsFailedApi ---
  describe('markDeploymentAsFailedApi', () => {
    it('calls api.post to /remotedeployment/{id}/failed', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await markDeploymentAsFailedApi(7)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/remotedeployment/7/failed'
      )
    })

    it('transforms result with transformAutoTestDeployment', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const result = await markDeploymentAsFailedApi(7)
      expect(mockTransformAutoTestDeployment).toHaveBeenCalled()
      expect(result._transformed).toBe('autoTestDeploy')
    })
  })
})

// ====================================================================
// 7. api/superseded-api.js
// ====================================================================
describe('api/superseded-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformSuperseded', () => {
    it('transforms data object correctly', () => {
      const data = {
        uuid: 'abc-123',
        kbId: 'KB001',
        title: 'Test Patch',
        supersedesString: 'KB000',
        extraField: 'ignored',
      }
      const result = transformSuperseded(data)
      expect(result).toEqual({
        uuid: 'abc-123',
        kbId: 'KB001',
        title: 'Test Patch',
        supersedesString: 'KB000',
        isExpanded: false,
      })
    })

    it('sets isExpanded to false', () => {
      const result = transformSuperseded({ uuid: '1', kbId: '2', title: '3', supersedesString: '4' })
      expect(result.isExpanded).toBe(false)
    })

    it('does not include extra fields from input', () => {
      const result = transformSuperseded({
        uuid: '1',
        kbId: '2',
        title: '3',
        supersedesString: '4',
        extra: 'should not appear',
      })
      expect(result).not.toHaveProperty('extra')
    })
  })

  describe('getSupersededApi', () => {
    it('calls api.get with /patch/superseded/{uuid}', async () => {
      mockApi.get.mockResolvedValue([
        { uuid: 'a', kbId: 'KB1', title: 'P1', supersedesString: 'S1' },
      ])
      await getSupersededApi('test-uuid')
      expect(mockApi.get).toHaveBeenCalledWith('/patch/superseded/test-uuid')
    })

    it('returns items array of transformed superseded objects', async () => {
      mockApi.get.mockResolvedValue([
        { uuid: 'a', kbId: 'KB1', title: 'P1', supersedesString: 'S1' },
        { uuid: 'b', kbId: 'KB2', title: 'P2', supersedesString: 'S2' },
      ])
      const result = await getSupersededApi('test-uuid')
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({
        uuid: 'a',
        kbId: 'KB1',
        title: 'P1',
        supersedesString: 'S1',
        isExpanded: false,
      })
    })

    it('handles empty response', async () => {
      mockApi.get.mockResolvedValue([])
      const result = await getSupersededApi('test-uuid')
      expect(result.items).toEqual([])
    })
  })

  describe('getSupersededByApi', () => {
    it('calls api.get with /patch/supersededBy/{uuid}', async () => {
      mockApi.get.mockResolvedValue([])
      await getSupersededByApi('test-uuid')
      expect(mockApi.get).toHaveBeenCalledWith(
        '/patch/supersededBy/test-uuid'
      )
    })

    it('returns items array of transformed superseded objects', async () => {
      mockApi.get.mockResolvedValue([
        { uuid: 'c', kbId: 'KB3', title: 'P3', supersedesString: 'S3' },
      ])
      const result = await getSupersededByApi('test-uuid')
      expect(result.items).toHaveLength(1)
      expect(result.items[0].isExpanded).toBe(false)
    })
  })
})

// ====================================================================
// 8. api/automatic-patch-deployment-api.js
// ====================================================================
describe('api/automatic-patch-deployment-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // --- getAutomaticPatchDeploymentsApi ---
  describe('getAutomaticPatchDeploymentsApi', () => {
    it('calls api.post to autopatchdeploy/search/byqual', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutomaticPatchDeploymentsApi(null, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        'autopatchdeploy/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
          notify: false,
        })
      )
    })

    it('returns items and total', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAutomaticPatchDeploymentsApi(null, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('transforms items with transformAutoPatchDeploymentList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAutomaticPatchDeploymentsApi(null, 10, 0)
      expect(mockTransformAutoPatchDeploymentList).toHaveBeenCalled()
      expect(result.items[0]._transformed).toBe('autoPatchDeployList')
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getAutomaticPatchDeploymentsApi(null, undefined, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        'autopatchdeploy/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })

    it('handles empty objectList gracefully', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const result = await getAutomaticPatchDeploymentsApi(null, 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  // --- createAutomaticPatchDeploymentApi ---
  describe('createAutomaticPatchDeploymentApi', () => {
    it('calls api.post to /autopatchdeploy', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await createAutomaticPatchDeploymentApi({ name: 'deploy1' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/autopatchdeploy',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms data with transformAutoPatchDeploymentForServer', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await createAutomaticPatchDeploymentApi({ name: 'deploy1' })
      expect(mockTransformAutoPatchDeploymentForServer).toHaveBeenCalledWith({
        name: 'deploy1',
      })
    })

    it('transforms result with transformAutoPatchDeploymentList', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      const result = await createAutomaticPatchDeploymentApi({
        name: 'deploy1',
      })
      expect(result._transformed).toBe('autoPatchDeployList')
    })
  })

  // --- updateAutomaticPatchDeploymentApi ---
  describe('updateAutomaticPatchDeploymentApi', () => {
    it('calls api.patch to /autopatchdeploy/{id}', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateAutomaticPatchDeploymentApi({ id: 5, name: 'updated' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/autopatchdeploy/5',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms data with transformAutoPatchDeploymentForServer', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await updateAutomaticPatchDeploymentApi({ id: 5, name: 'updated' })
      expect(mockTransformAutoPatchDeploymentForServer).toHaveBeenCalledWith({
        id: 5,
        name: 'updated',
      })
    })

    it('transforms result with transformAutoPatchDeploymentList', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      const result = await updateAutomaticPatchDeploymentApi({ id: 5 })
      expect(result._transformed).toBe('autoPatchDeployList')
    })
  })

  // --- deleteAutomaticPatchDeploymentApi ---
  describe('deleteAutomaticPatchDeploymentApi', () => {
    it('calls api.delete to /autopatchdeploy/{id}', () => {
      mockApi.delete.mockResolvedValue({})
      deleteAutomaticPatchDeploymentApi(5)
      expect(mockApi.delete).toHaveBeenCalledWith(
        '/autopatchdeploy/5',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- getAutomaticPatchDeploymentApi ---
  describe('getAutomaticPatchDeploymentApi', () => {
    it('calls api.get to /autopatchdeploy/{id}', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      await getAutomaticPatchDeploymentApi(5)
      expect(mockApi.get).toHaveBeenCalledWith('/autopatchdeploy/5')
    })

    it('transforms result with transformAutoPatchDeploymentList', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      const result = await getAutomaticPatchDeploymentApi(5)
      expect(mockTransformAutoPatchDeploymentList).toHaveBeenCalled()
      expect(result._transformed).toBe('autoPatchDeployList')
    })
  })

  // --- toggleEnablePatchDeploymentApi ---
  describe('toggleEnablePatchDeploymentApi', () => {
    it('calls api.patch to /autopatchdeploy/{id} with data', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      await toggleEnablePatchDeploymentApi({ id: 5, enabled: true })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/autopatchdeploy/5',
        { id: 5, enabled: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms result with transformAutoPatchDeploymentList', async () => {
      mockApi.patch.mockResolvedValue({ id: 5 })
      const result = await toggleEnablePatchDeploymentApi({
        id: 5,
        enabled: true,
      })
      expect(result._transformed).toBe('autoPatchDeployList')
    })
  })
})
