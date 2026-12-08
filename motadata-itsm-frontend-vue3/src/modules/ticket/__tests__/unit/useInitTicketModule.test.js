import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock all store helpers
const mockFetchPage = vi.fn().mockResolvedValue({})
vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))

const mockFetchStatus = vi.fn().mockResolvedValue({})
vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockFetchStatus }),
}))

const mockFetchCategories = vi.fn().mockResolvedValue({})
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: mockFetchCategories }),
}))

const mockFetchPriorities = vi.fn().mockResolvedValue({})
vi.mock('@state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: mockFetchPriorities }),
}))

const mockFetchImpact = vi.fn().mockResolvedValue({})
vi.mock('@state/impact/helpers', () => ({
  useImpactMethods: () => ({ fetchImpact: mockFetchImpact }),
}))

const mockFetchCustomRules = vi.fn().mockResolvedValue({})
const mockFetchDialogRules = vi.fn().mockResolvedValue({})
vi.mock('@state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({
    fetchCustomRules: mockFetchCustomRules,
    fetchDialogRules: mockFetchDialogRules,
  }),
}))

const mockFetchBusinessServices = vi.fn().mockResolvedValue({})
vi.mock('@state/business-service/helpers', () => ({
  useBusinessServiceMethods: () => ({
    fetchBusinessServices: mockFetchBusinessServices,
  }),
}))

const mockFetchRiskTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/risk-type/helpers', () => ({
  useRiskTypeMethods: () => ({ fetchRiskTypes: mockFetchRiskTypes }),
}))

const mockFetchChangeTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/change-type/helpers', () => ({
  useChangeTypeMethods: () => ({ fetchChangeTypes: mockFetchChangeTypes }),
}))

const mockFetchReasonTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/reason-type/helpers', () => ({
  useReasonTypeMethods: () => ({ fetchReasonTypes: mockFetchReasonTypes }),
}))

const mockFetchReleaseRiskTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/release-risk-type/helpers', () => ({
  useReleaseRiskTypeMethods: () => ({
    fetchReleaseRiskTypes: mockFetchReleaseRiskTypes,
  }),
}))

const mockFetchReleaseTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/release-type/helpers', () => ({
  useReleaseTypeMethods: () => ({
    fetchReleaseTypes: mockFetchReleaseTypes,
  }),
}))

const mockFetchReleaseReasonTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/release-reason-type/helpers', () => ({
  useReleaseReasonTypeMethods: () => ({
    fetchReleaseReasonTypes: mockFetchReleaseReasonTypes,
  }),
}))

const mockFetchFieldMapping = vi.fn().mockResolvedValue({})
vi.mock('@state/field-mapping/helpers', () => ({
  useFieldMappingMethods: () => ({
    fetchFieldMapping: mockFetchFieldMapping,
  }),
}))

const mockSetCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
  }),
}))

const mockInitPreference = vi.fn().mockResolvedValue({})
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference: mockInitPreference }),
}))

const mockFetchUrgencies = vi.fn().mockResolvedValue({})
vi.mock('@/state/urgency', () => ({
  useUrgencyMethods: () => ({ fetchUrgencies: mockFetchUrgencies }),
}))

const mockFetchLocation = vi.fn().mockResolvedValue({})
vi.mock('@/state/location', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))

const mockFetchSource = vi.fn().mockResolvedValue({})
vi.mock('@/state/source', () => ({
  useSourceMethods: () => ({ fetchSource: mockFetchSource }),
}))

const mockInitUserGroups = vi.fn().mockResolvedValue({})
vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInitUserGroups }),
}))

const mockInitTechnicians = vi.fn().mockResolvedValue({})
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInitTechnicians }),
}))

const mockInitAssetTypes = vi.fn().mockResolvedValue({})
vi.mock('@/state/asset-type', () => ({
  useAssetTypeMethods: () => ({ initAssetTypes: mockInitAssetTypes }),
}))

const mockInitCiTypes = vi.fn().mockResolvedValue({})
vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: () => ({ initCiTypes: mockInitCiTypes }),
}))

const mockInitCompany = vi.fn().mockResolvedValue({})
vi.mock('@/state/company/helpers', () => ({
  useCompanyMethods: () => ({ initCompany: mockInitCompany }),
}))

const mockCanViewTask = vi.hoisted(() => ({ value: false }))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canViewTask: () => mockCanViewTask.value,
  }),
}))

const mockInitTaskType = vi.fn().mockResolvedValue({})
vi.mock('@/state/task', () => ({
  useTaskMethods: () => ({ initTaskType: mockInitTaskType }),
}))

const mockFetchCurrency = vi.fn().mockResolvedValue({})
vi.mock('@/state/currency', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: mockFetchCurrency }),
}))

const mockFetchDepartments = vi.fn().mockResolvedValue({})
vi.mock('@/state/department', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))

const mockAvailableModules = vi.hoisted(() => ({
  value: ['request', 'problem', 'change', 'release', 'asset', 'cmdb', 'service_catalog'],
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: mockAvailableModules,
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    PURCHASE: 'purchase',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockIsPortalLogin = vi.fn(() => false)
vi.mock('@utils/auth', () => ({
  isPortalLogin: () => mockIsPortalLogin(),
}))

import { useInitTicketModule } from '../../composables/useInitTicketModule.js'

describe('useInitTicketModule', () => {
  let initTicketModule

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockCanViewTask.value = false
    mockAvailableModules.value = [
      'request',
      'problem',
      'change',
      'release',
      'asset',
      'cmdb',
      'service_catalog',
    ]
    initTicketModule = useInitTicketModule()
  })

  // Bug 51015: the portal change approval passes skipAssetLookups so no asset/CMDB lookup is requested
  describe('skipAssetLookups option', () => {
    it('skips asset and CMDB status, asset categories, asset and CI types', async () => {
      await initTicketModule('change', false, { skipAssetLookups: true })
      expect(mockFetchStatus).toHaveBeenCalledWith('change')
      expect(mockFetchCategories).toHaveBeenCalledWith('change')
      expect(mockFetchStatus).not.toHaveBeenCalledWith('asset')
      expect(mockFetchStatus).not.toHaveBeenCalledWith('cmdb')
      expect(mockFetchCategories).not.toHaveBeenCalledWith('asset')
      expect(mockInitAssetTypes).not.toHaveBeenCalled()
      expect(mockInitCiTypes).not.toHaveBeenCalled()
    })

    it('fetches asset and CMDB lookups by default', async () => {
      await initTicketModule('change', false)
      expect(mockFetchStatus).toHaveBeenCalledWith('asset')
      expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
      expect(mockFetchCategories).toHaveBeenCalledWith('asset')
      expect(mockInitAssetTypes).toHaveBeenCalled()
      expect(mockInitCiTypes).toHaveBeenCalled()
    })
  })

  it('returns an async function', () => {
    expect(typeof initTicketModule).toBe('function')
  })

  it('does nothing when moduleName is falsy', async () => {
    await initTicketModule(null)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
    expect(mockFetchPage).not.toHaveBeenCalled()
  })

  it('sets current module to "ticket" by default', async () => {
    await initTicketModule('request')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('ticket')
  })

  it('skips setCurrentModule when setCurrentModule=false', async () => {
    await initTicketModule('request', false)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('skips the saved-search page fetch on the support portal', async () => {
    mockIsPortalLogin.mockReturnValueOnce(true)
    await initTicketModule('change')
    expect(mockFetchPage).not.toHaveBeenCalled()
    expect(mockFetchStatus).toHaveBeenCalledWith('change')
  })

  describe('common fetches (all module types)', () => {
    it('fetches page, preferences, status, categories, priority, urgency, impact', async () => {
      await initTicketModule('request')
      expect(mockFetchPage).toHaveBeenCalledWith('request')
      expect(mockInitPreference).toHaveBeenCalled()
      expect(mockFetchStatus).toHaveBeenCalledWith('request')
      expect(mockFetchCategories).toHaveBeenCalledWith('request')
      expect(mockFetchPriorities).toHaveBeenCalled()
      expect(mockFetchUrgencies).toHaveBeenCalled()
      expect(mockFetchImpact).toHaveBeenCalled()
    })

    it('fetches location, custom rules, user groups, technicians, company', async () => {
      await initTicketModule('request')
      expect(mockFetchLocation).toHaveBeenCalled()
      expect(mockFetchCustomRules).toHaveBeenCalledWith('request')
      expect(mockInitUserGroups).toHaveBeenCalled()
      expect(mockInitTechnicians).toHaveBeenCalled()
      expect(mockInitCompany).toHaveBeenCalled()
    })

    it('fetches currency and departments', async () => {
      await initTicketModule('request')
      expect(mockFetchCurrency).toHaveBeenCalled()
      expect(mockFetchDepartments).toHaveBeenCalled()
    })

    it('fetches PURCHASE status', async () => {
      await initTicketModule('request')
      expect(mockFetchStatus).toHaveBeenCalledWith('purchase')
    })

    it('fetches ASSET status and categories when asset module is available', async () => {
      await initTicketModule('request')
      expect(mockFetchStatus).toHaveBeenCalledWith('asset')
      expect(mockFetchCategories).toHaveBeenCalledWith('asset')
      expect(mockInitAssetTypes).toHaveBeenCalled()
      expect(mockInitCiTypes).toHaveBeenCalled()
    })

    it('skips asset-related fetches when asset module is not available', async () => {
      mockAvailableModules.value = ['request']
      await initTicketModule('request')
      expect(mockInitAssetTypes).not.toHaveBeenCalled()
    })

    it('fetches CMDB status when cmdb module is available', async () => {
      await initTicketModule('request')
      expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
    })

    it('skips CMDB status when cmdb module is not available', async () => {
      mockAvailableModules.value = ['request', 'asset']
      await initTicketModule('request')
      const cmdbCalls = mockFetchStatus.mock.calls.filter((c) => c[0] === 'cmdb')
      expect(cmdbCalls).toHaveLength(0)
    })

    it('skips CI types when asset module is not available', async () => {
      mockAvailableModules.value = ['request']
      await initTicketModule('request')
      expect(mockInitCiTypes).not.toHaveBeenCalled()
    })

    it('skips asset categories when asset module is not available', async () => {
      mockAvailableModules.value = ['request']
      await initTicketModule('request')
      const assetCatCalls = mockFetchCategories.mock.calls.filter((c) => c[0] === 'asset')
      expect(assetCatCalls).toHaveLength(0)
    })

    it('skips asset status when asset module is not available', async () => {
      mockAvailableModules.value = ['request']
      await initTicketModule('request')
      const assetStatusCalls = mockFetchStatus.mock.calls.filter((c) => c[0] === 'asset')
      expect(assetStatusCalls).toHaveLength(0)
    })
  })

  describe('REQUEST-specific fetches', () => {
    it('fetches field mapping and source for request', async () => {
      await initTicketModule('request')
      expect(mockFetchFieldMapping).toHaveBeenCalledWith('request')
      expect(mockFetchSource).toHaveBeenCalled()
    })

    it('fetches service catalog rules when available', async () => {
      await initTicketModule('request')
      expect(mockFetchCustomRules).toHaveBeenCalledWith('service_catalog')
      expect(mockFetchCategories).toHaveBeenCalledWith('service_catalog')
    })

    it('skips service catalog fetches when not available', async () => {
      mockAvailableModules.value = ['request', 'asset']
      await initTicketModule('request')
      const scCustomRules = mockFetchCustomRules.mock.calls.filter(
        (c) => c[0] === 'service_catalog'
      )
      expect(scCustomRules).toHaveLength(0)
      const scCategories = mockFetchCategories.mock.calls.filter((c) => c[0] === 'service_catalog')
      expect(scCategories).toHaveLength(0)
    })

    it('does not fetch request-specific data for problem module', async () => {
      await initTicketModule('problem')
      expect(mockFetchFieldMapping).not.toHaveBeenCalled()
      expect(mockFetchSource).not.toHaveBeenCalled()
    })
  })

  describe('PROBLEM-specific fetches', () => {
    it('fetches business services for problem', async () => {
      await initTicketModule('problem')
      expect(mockFetchBusinessServices).toHaveBeenCalled()
    })

    it('does not fetch business services for request', async () => {
      await initTicketModule('request')
      expect(mockFetchBusinessServices).not.toHaveBeenCalled()
    })
  })

  describe('CHANGE-specific fetches', () => {
    it('fetches risk types, change types, reason types for change', async () => {
      await initTicketModule('change')
      expect(mockFetchRiskTypes).toHaveBeenCalled()
      expect(mockFetchChangeTypes).toHaveBeenCalled()
      expect(mockFetchReasonTypes).toHaveBeenCalled()
    })

    it('does not fetch change-specific data for request', async () => {
      await initTicketModule('request')
      expect(mockFetchRiskTypes).not.toHaveBeenCalled()
      expect(mockFetchChangeTypes).not.toHaveBeenCalled()
    })
  })

  describe('RELEASE-specific fetches', () => {
    it('fetches release risk types, release types, release reason types for release', async () => {
      await initTicketModule('release')
      expect(mockFetchReleaseRiskTypes).toHaveBeenCalled()
      expect(mockFetchReleaseTypes).toHaveBeenCalled()
      expect(mockFetchReleaseReasonTypes).toHaveBeenCalled()
    })
  })

  describe('task fetches', () => {
    it('fetches task status and type when canViewTask is true', async () => {
      mockCanViewTask.value = true
      await initTicketModule('request')
      expect(mockFetchStatus).toHaveBeenCalledWith('task')
      expect(mockInitTaskType).toHaveBeenCalled()
    })

    it('does not fetch task data when canViewTask is false', async () => {
      mockCanViewTask.value = false
      await initTicketModule('request')
      expect(mockInitTaskType).not.toHaveBeenCalled()
    })
  })
})
