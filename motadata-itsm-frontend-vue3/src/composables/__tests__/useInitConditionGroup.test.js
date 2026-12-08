import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

// Mock all store helper methods
const mockInitUserGroups = vi.fn().mockResolvedValue([])
const mockInitAssetTypes = vi.fn().mockResolvedValue([])
const mockInitCiTypes = vi.fn().mockResolvedValue([])
const mockFetchStatus = vi.fn().mockResolvedValue([])
const mockFetchCategories = vi.fn().mockResolvedValue([])
const mockFetchPriorities = vi.fn().mockResolvedValue([])
const mockFetchUrgencies = vi.fn().mockResolvedValue([])
const mockFetchImpact = vi.fn().mockResolvedValue([])
const mockFetchLocation = vi.fn().mockResolvedValue([])
const mockFetchSource = vi.fn().mockResolvedValue([])
const mockFetchDepartments = vi.fn().mockResolvedValue([])
const mockInitTechnicians = vi.fn().mockResolvedValue([])
const mockInitCompany = vi.fn().mockResolvedValue([])
const mockFetchRiskTypes = vi.fn().mockResolvedValue([])
const mockFetchChangeTypes = vi.fn().mockResolvedValue([])
const mockFetchReasonTypes = vi.fn().mockResolvedValue([])
const mockFetchReleaseRiskTypes = vi.fn().mockResolvedValue([])
const mockFetchReleaseTypes = vi.fn().mockResolvedValue([])
const mockFetchReleaseReasonTypes = vi.fn().mockResolvedValue([])
const mockFetchBusinessServices = vi.fn().mockResolvedValue([])
const mockSetCurrentModule = vi.fn()

vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: vi.fn(() => ({ initUserGroups: mockInitUserGroups })),
}))
vi.mock('@state/asset-type', () => ({
  useAssetTypeMethods: vi.fn(() => ({ initAssetTypes: mockInitAssetTypes })),
}))
vi.mock('@state/ci-type', () => ({
  useCiTypeMethods: vi.fn(() => ({ initCiTypes: mockInitCiTypes })),
}))
vi.mock('@state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({ fetch: mockFetchStatus })),
  useStatusComputed: vi.fn(() => ({})),
}))
vi.mock('@state/category/helpers', () => ({
  useCategoryMethods: vi.fn(() => ({ fetchCategories: mockFetchCategories })),
  useCategoryComputed: vi.fn(() => ({})),
}))
vi.mock('@state/priority/helpers', () => ({
  usePriorityMethods: vi.fn(() => ({ fetchPriorities: mockFetchPriorities })),
  usePriorityComputed: vi.fn(() => ({})),
}))
vi.mock('@state/urgency', () => ({
  useUrgencyMethods: vi.fn(() => ({ fetchUrgencies: mockFetchUrgencies })),
}))
vi.mock('@state/impact/helpers', () => ({
  useImpactMethods: vi.fn(() => ({ fetchImpact: mockFetchImpact })),
  useImpactComputed: vi.fn(() => ({})),
}))
vi.mock('@state/location', () => ({
  useLocationMethods: vi.fn(() => ({ fetchLocation: mockFetchLocation })),
}))
vi.mock('@state/source', () => ({
  useSourceMethods: vi.fn(() => ({ fetchSource: mockFetchSource })),
}))
vi.mock('@state/department', () => ({
  useDepartmentMethods: vi.fn(() => ({ fetchDepartments: mockFetchDepartments })),
}))
vi.mock('@state/technician/helpers', () => ({
  useTechnicianMethods: vi.fn(() => ({ initTechnicians: mockInitTechnicians })),
  useTechnicianComputed: vi.fn(() => ({})),
}))
vi.mock('@state/company/helpers', () => ({
  useCompanyMethods: vi.fn(() => ({ initCompany: mockInitCompany })),
  useCompanyComputed: vi.fn(() => ({})),
}))
vi.mock('@state/risk-type/helpers', () => ({
  useRiskTypeMethods: vi.fn(() => ({ fetchRiskTypes: mockFetchRiskTypes })),
}))
vi.mock('@state/change-type/helpers', () => ({
  useChangeTypeMethods: vi.fn(() => ({ fetchChangeTypes: mockFetchChangeTypes })),
}))
vi.mock('@state/reason-type/helpers', () => ({
  useReasonTypeMethods: vi.fn(() => ({ fetchReasonTypes: mockFetchReasonTypes })),
}))
vi.mock('@state/release-risk-type/helpers', () => ({
  useReleaseRiskTypeMethods: vi.fn(() => ({ fetchReleaseRiskTypes: mockFetchReleaseRiskTypes })),
}))
vi.mock('@state/release-type/helpers', () => ({
  useReleaseTypeMethods: vi.fn(() => ({ fetchReleaseTypes: mockFetchReleaseTypes })),
}))
vi.mock('@state/release-reason-type/helpers', () => ({
  useReleaseReasonTypeMethods: vi.fn(() => ({
    fetchReleaseReasonTypes: mockFetchReleaseReasonTypes,
  })),
}))
vi.mock('@state/business-service/helpers', () => ({
  useBusinessServiceMethods: vi.fn(() => ({ fetchBusinessServices: mockFetchBusinessServices })),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: mockSetCurrentModule,
  })),
}))

// Mock report helpers
vi.mock('../../../src/modules/reports/helpers/module-initializers', () => ({
  getModuleType: vi.fn((mod) => {
    if (['request', 'problem', 'change', 'release'].includes(mod)) return 'ticket'
    if (['asset', 'cmdb'].includes(mod)) return 'asset'
    return 'other'
  }),
  isTicketModule: vi.fn((mod) => ['request', 'problem', 'change', 'release'].includes(mod)),
  isAssetModule: vi.fn((mod) => ['asset'].includes(mod)),
  isServiceModule: vi.fn((mod) => ['service_catalog', 'software_license'].includes(mod)),
}))

vi.mock('../../../src/modules/reports/config', () => ({
  default: { routeNamePrefix: 'reports' },
}))

import { useInitConditionGroup } from '../useInitConditionGroup'

describe('useInitConditionGroup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns a function', () => {
    const initConditionGroup = useInitConditionGroup()
    expect(typeof initConditionGroup).toBe('function')
  })

  it('returns early when no moduleName provided', async () => {
    const initConditionGroup = useInitConditionGroup()
    await initConditionGroup()
    expect(mockInitUserGroups).not.toHaveBeenCalled()
  })

  it('sets current module by default', async () => {
    const initConditionGroup = useInitConditionGroup()
    await initConditionGroup('request')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('reports')
  })

  it('skips setting current module when setCurrentModule=false', async () => {
    const initConditionGroup = useInitConditionGroup()
    await initConditionGroup('request', false)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('fetches common stores for any module', async () => {
    const initConditionGroup = useInitConditionGroup()
    await initConditionGroup('request')

    expect(mockInitUserGroups).toHaveBeenCalled()
    expect(mockInitAssetTypes).toHaveBeenCalled()
    expect(mockInitCiTypes).toHaveBeenCalled()
    expect(mockInitTechnicians).toHaveBeenCalled()
    expect(mockInitCompany).toHaveBeenCalled()
    expect(mockFetchLocation).toHaveBeenCalled()
    expect(mockFetchDepartments).toHaveBeenCalled()
  })

  describe('ticket modules', () => {
    it('fetches ticket-specific stores for request module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('request')

      expect(mockFetchStatus).toHaveBeenCalledWith('request')
      expect(mockFetchCategories).toHaveBeenCalledWith('request')
      expect(mockFetchPriorities).toHaveBeenCalled()
      expect(mockFetchUrgencies).toHaveBeenCalled()
      expect(mockFetchImpact).toHaveBeenCalled()
      expect(mockFetchSource).toHaveBeenCalled()
    })

    it('fetches business services for problem module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('problem')

      expect(mockFetchBusinessServices).toHaveBeenCalled()
    })

    it('does NOT fetch business services for request module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('request')

      expect(mockFetchBusinessServices).not.toHaveBeenCalled()
    })

    it('fetches risk/change/reason types for change module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('change')

      expect(mockFetchRiskTypes).toHaveBeenCalled()
      expect(mockFetchChangeTypes).toHaveBeenCalled()
      expect(mockFetchReasonTypes).toHaveBeenCalled()
    })

    it('fetches release-specific types for release module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('release')

      expect(mockFetchReleaseRiskTypes).toHaveBeenCalled()
      expect(mockFetchReleaseTypes).toHaveBeenCalled()
      expect(mockFetchReleaseReasonTypes).toHaveBeenCalled()
    })
  })

  describe('asset modules', () => {
    it('fetches asset-specific stores', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('asset')

      expect(mockFetchStatus).toHaveBeenCalledWith('asset')
      expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
      expect(mockFetchCategories).toHaveBeenCalledWith('asset')
      expect(mockFetchImpact).toHaveBeenCalled()
    })

    it('does NOT fetch ticket-specific stores for asset module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('asset')

      expect(mockFetchPriorities).not.toHaveBeenCalled()
      expect(mockFetchUrgencies).not.toHaveBeenCalled()
      expect(mockFetchSource).not.toHaveBeenCalled()
    })
  })

  describe('service modules', () => {
    // Bug: Service Catalog reports lost their Status condition data after a hard
    // refresh because initConditionGroup never fetched any status for service
    // modules. The FlotoStatusPicker maps service_catalog -> request, so the
    // Request status must be fetched.
    it('fetches request status for service_catalog module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('service_catalog')

      expect(mockFetchStatus).toHaveBeenCalledWith('request')
    })

    it('does NOT fetch ticket-specific stores for service_catalog module', async () => {
      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('service_catalog')

      expect(mockFetchPriorities).not.toHaveBeenCalled()
      expect(mockFetchUrgencies).not.toHaveBeenCalled()
      expect(mockFetchCategories).not.toHaveBeenCalled()
    })
  })

  describe('cmdb module', () => {
    it('fetches CMDB status', async () => {
      const { isAssetModule } =
        await import('../../../src/modules/reports/helpers/module-initializers')
      isAssetModule.mockReturnValueOnce(false)

      const initConditionGroup = useInitConditionGroup()
      await initConditionGroup('cmdb')

      expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
    })
  })
})
