import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock all state helpers
const mockStatusFetch = vi.fn().mockResolvedValue()
const mockFetchUrgencies = vi.fn().mockResolvedValue()
const mockFetchImpact = vi.fn().mockResolvedValue()
const mockFetchPriorities = vi.fn().mockResolvedValue()
const mockFetchLocation = vi.fn().mockResolvedValue()
const mockFetchSource = vi.fn().mockResolvedValue()
const mockFetchDepartments = vi.fn().mockResolvedValue()
const mockFetchCategories = vi.fn().mockResolvedValue()
const mockFetchTechnicianGroups = vi.fn().mockResolvedValue()
const mockFetchRequesterGroups = vi.fn().mockResolvedValue()
const mockFetchForm = vi.fn().mockResolvedValue()
const mockFetchTimezone = vi.fn().mockResolvedValue()
const mockFetchCurrency = vi.fn().mockResolvedValue()
const mockFetchUserSecurityConfigs = vi.fn().mockResolvedValue()
const mockFetchTechnicians = vi.fn().mockResolvedValue()
const mockFetchCustomRules = vi.fn().mockResolvedValue()
const mockFetchProjectRiskTypes = vi.fn().mockResolvedValue()
const mockFetchProjectTypes = vi.fn().mockResolvedValue()
const mockFetchUserGroups = vi.fn().mockResolvedValue()
const mockFetchAssetTypes = vi.fn().mockResolvedValue()
const mockFetchCiTypes = vi.fn().mockResolvedValue()

let mockIsLoggedIn = true
let mockHasProjectRequesterLicense = false

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockStatusFetch }),
}))
vi.mock('@/state/urgency', () => ({
  useUrgencyMethods: () => ({ fetchUrgencies: mockFetchUrgencies }),
}))
vi.mock('@/state/impact', () => ({
  useImpactMethods: () => ({ fetchImpact: mockFetchImpact }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: mockFetchPriorities }),
}))
vi.mock('@/state/location', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))
vi.mock('@/state/source', () => ({
  useSourceMethods: () => ({ fetchSource: mockFetchSource }),
}))
vi.mock('@/state/department', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: mockFetchCategories }),
}))
vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({
    fetchTechnicianGroups: mockFetchTechnicianGroups,
    fetchRequesterGroups: mockFetchRequesterGroups,
    fetchUserGroups: mockFetchUserGroups,
  }),
}))
vi.mock('@/state/form', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))
vi.mock('@/state/timezone', () => ({
  useTimezoneMethods: () => ({ fetchTimezone: mockFetchTimezone }),
}))
vi.mock('@/state/currency', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: mockFetchCurrency }),
}))
vi.mock('@/state/user-security-config', () => ({
  useUserSecurityConfigMethods: () => ({
    fetchUserSecurityConfigs: mockFetchUserSecurityConfigs,
  }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules: mockFetchCustomRules }),
}))
vi.mock('@/state/business-service/helpers', () => ({
  useBusinessServiceMethods: () => ({}),
}))
vi.mock('@/state/risk-type/helpers', () => ({
  useRiskTypeMethods: () => ({}),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeMethods: () => ({}),
}))
vi.mock('@/state/reason-type/helpers', () => ({
  useReasonTypeMethods: () => ({}),
}))
vi.mock('@/state/release-risk-type/helpers', () => ({
  useReleaseRiskTypeMethods: () => ({}),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeMethods: () => ({}),
}))
vi.mock('@/state/release-reason-type/helpers', () => ({
  useReleaseReasonTypeMethods: () => ({}),
}))
vi.mock('@/state/field-mapping/helpers', () => ({
  useFieldMappingMethods: () => ({}),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({}),
}))
vi.mock('@/state/asset-type', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes: mockFetchAssetTypes }),
}))
vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes: mockFetchCiTypes }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: mockFetchTechnicians }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({}),
}))
vi.mock('@/state/project-risk-type/helpers', () => ({
  useProjectRiskTypeMethods: () => ({ fetchProjectRiskTypes: mockFetchProjectRiskTypes }),
}))
vi.mock('@/state/project-type/helpers', () => ({
  useProjectTypeMethods: () => ({ fetchProjectTypes: mockFetchProjectTypes }),
}))
vi.mock('@/utils/auth', () => ({
  isLoggedIn: () => mockIsLoggedIn,
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: { value: mockHasProjectRequesterLicense },
  }),
}))
const mockPortalConfig = {
  allowRequesterToAccessServiceRequest: true,
  allowGuestToCreateIncident: true,
  allowGuestToRequestForService: true,
  allowReqToAccessMyChanges: true,
  allowReqToAccessMyAsset: true,
  allowToLinkAsset: true,
}
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToAccessServiceRequest: {
      get value() {
        return mockPortalConfig.allowRequesterToAccessServiceRequest
      },
    },
    allowGuestToCreateIncident: {
      get value() {
        return mockPortalConfig.allowGuestToCreateIncident
      },
    },
    allowGuestToRequestForService: {
      get value() {
        return mockPortalConfig.allowGuestToRequestForService
      },
    },
    allowReqToAccessMyChanges: {
      get value() {
        return mockPortalConfig.allowReqToAccessMyChanges
      },
    },
    allowReqToAccessMyAsset: {
      get value() {
        return mockPortalConfig.allowReqToAccessMyAsset
      },
    },
    allowToLinkAsset: {
      get value() {
        return mockPortalConfig.allowToLinkAsset
      },
    },
  }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    FEEDBACK: 'feedback',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    TASK: 'task',
    ASSET_MOVEMENT: 'asset_movement',
    PROJECT: 'project',
  },
}))

import { useInitSupportPortalModule } from '../useInitSupportPortalModule'

describe('useInitSupportPortalModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoggedIn = true
    mockHasProjectRequesterLicense = false
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns an async function', () => {
    const init = useInitSupportPortalModule()
    expect(typeof init).toBe('function')
  })

  describe('common fetches (for all users)', () => {
    it('fetches request status', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockStatusFetch).toHaveBeenCalledWith('request')
    })

    it('fetches urgencies', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchUrgencies).toHaveBeenCalled()
    })

    it('fetches impact', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchImpact).toHaveBeenCalled()
    })

    it('fetches priorities', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchPriorities).toHaveBeenCalled()
    })

    it('fetches locations', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchLocation).toHaveBeenCalled()
    })

    it('fetches source', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchSource).toHaveBeenCalled()
    })

    it('fetches departments', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchDepartments).toHaveBeenCalled()
    })

    it('fetches request categories', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchCategories).toHaveBeenCalledWith('request')
    })

    it('fetches service catalog categories', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchCategories).toHaveBeenCalledWith('service_catalog')
    })

    it('skips service catalog categories when SR and guest SR are both off', async () => {
      mockPortalConfig.allowRequesterToAccessServiceRequest = false
      mockPortalConfig.allowGuestToRequestForService = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchCategories).not.toHaveBeenCalledWith('service_catalog')
      mockPortalConfig.allowRequesterToAccessServiceRequest = true
      mockPortalConfig.allowGuestToRequestForService = true
    })

    it('fetches technician groups', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchTechnicianGroups).toHaveBeenCalled()
    })

    it('fetches requester groups', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchRequesterGroups).toHaveBeenCalled()
    })

    it('fetches request form', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).toHaveBeenCalledWith('request')
    })

    it('skips request form for guest when only guest SR is allowed', async () => {
      mockIsLoggedIn = false
      mockPortalConfig.allowGuestToCreateIncident = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).not.toHaveBeenCalledWith('request')
      mockPortalConfig.allowGuestToCreateIncident = true
    })

    it('fetches request form when logged in even if guest incident is off', async () => {
      mockIsLoggedIn = true
      mockPortalConfig.allowGuestToCreateIncident = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).toHaveBeenCalledWith('request')
      mockPortalConfig.allowGuestToCreateIncident = true
    })

    it('fetches feedback form', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).toHaveBeenCalledWith('feedback')
    })

    it('fetches timezone', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchTimezone).toHaveBeenCalled()
    })

    it('fetches currency', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchCurrency).toHaveBeenCalled()
    })

    it('fetches user security configs', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchUserSecurityConfigs).toHaveBeenCalled()
    })

    it('does not fetch technicians for guests', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchTechnicians).not.toHaveBeenCalled()
    })

    it('fetches technicians when logged in', async () => {
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchTechnicians).toHaveBeenCalled()
    })
  })

  describe('logged-in user additional fetches', () => {
    it('fetches additional statuses when logged in', async () => {
      const init = useInitSupportPortalModule()
      await init()
      expect(mockStatusFetch).toHaveBeenCalledWith('problem')
      expect(mockStatusFetch).toHaveBeenCalledWith('change')
      expect(mockStatusFetch).toHaveBeenCalledWith('release')
      expect(mockStatusFetch).toHaveBeenCalledWith('asset')
      expect(mockStatusFetch).toHaveBeenCalledWith('cmdb')
      expect(mockStatusFetch).toHaveBeenCalledWith('purchase')
      expect(mockStatusFetch).toHaveBeenCalledWith('task')
      expect(mockStatusFetch).toHaveBeenCalledWith('asset_movement')
    })

    it('fetches additional categories when logged in', async () => {
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchCategories).toHaveBeenCalledWith('problem')
      expect(mockFetchCategories).toHaveBeenCalledWith('change')
      expect(mockFetchCategories).toHaveBeenCalledWith('release')
      expect(mockFetchCategories).toHaveBeenCalledWith('asset')
    })

    it('fetches change and asset forms when logged in', async () => {
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).toHaveBeenCalledWith('change')
      expect(mockFetchForm).toHaveBeenCalledWith('asset')
    })

    it('never fetches problem/release/purchase forms (portal has no access to them)', async () => {
      mockHasProjectRequesterLicense = true
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).not.toHaveBeenCalledWith('problem')
      expect(mockFetchForm).not.toHaveBeenCalledWith('release')
      expect(mockFetchForm).not.toHaveBeenCalledWith('purchase')
    })

    it('skips change/asset forms when the portal flags are off', async () => {
      mockPortalConfig.allowReqToAccessMyChanges = false
      mockPortalConfig.allowReqToAccessMyAsset = false
      mockPortalConfig.allowToLinkAsset = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).not.toHaveBeenCalledWith('change')
      expect(mockFetchForm).not.toHaveBeenCalledWith('asset')
      expect(mockFetchForm).toHaveBeenCalledWith('feedback')
      mockPortalConfig.allowReqToAccessMyChanges = true
      mockPortalConfig.allowReqToAccessMyAsset = true
      mockPortalConfig.allowToLinkAsset = true
    })

    it('fetches asset types when logged in', async () => {
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchAssetTypes).toHaveBeenCalled()
    })

    it('fetches CI types when logged in', async () => {
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchCiTypes).toHaveBeenCalled()
    })

    it('does NOT fetch additional data when not logged in', async () => {
      mockIsLoggedIn = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockStatusFetch).not.toHaveBeenCalledWith('problem')
      expect(mockFetchAssetTypes).not.toHaveBeenCalled()
      expect(mockFetchCiTypes).not.toHaveBeenCalled()
    })
  })

  describe('project license fetches', () => {
    it('fetches project data when hasProjectRequesterLicense is true', async () => {
      mockHasProjectRequesterLicense = true
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).toHaveBeenCalledWith('project')
      expect(mockFetchForm).toHaveBeenCalledWith('task')
      expect(mockFetchProjectRiskTypes).toHaveBeenCalled()
      expect(mockFetchProjectTypes).toHaveBeenCalled()
      expect(mockFetchCustomRules).toHaveBeenCalledWith('project')
      expect(mockFetchUserGroups).toHaveBeenCalled()
    })

    it('does NOT fetch project data when hasProjectRequesterLicense is false', async () => {
      mockHasProjectRequesterLicense = false
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchForm).not.toHaveBeenCalledWith('project')
      expect(mockFetchProjectRiskTypes).not.toHaveBeenCalled()
      expect(mockFetchProjectTypes).not.toHaveBeenCalled()
    })

    it('does NOT fetch project data when not logged in', async () => {
      mockIsLoggedIn = false
      mockHasProjectRequesterLicense = true
      const init = useInitSupportPortalModule()
      await init()
      expect(mockFetchProjectRiskTypes).not.toHaveBeenCalled()
    })
  })

  describe('core / secondary split', () => {
    it('rejects when a core fetch fails (core is awaited, not swallowed)', async () => {
      mockIsLoggedIn = false
      // fetchUrgencies is part of the awaited core set
      mockFetchUrgencies.mockRejectedValueOnce(new Error('core down'))
      const init = useInitSupportPortalModule()
      await expect(init()).rejects.toThrow('core down')
    })

    it('still resolves when a secondary fetch fails (background, swallowed)', async () => {
      mockIsLoggedIn = false
      // fetchLocation is a background secondary fetch — its failure must not break init
      mockFetchLocation.mockRejectedValueOnce(new Error('secondary down'))
      const init = useInitSupportPortalModule()
      await expect(init()).resolves.toBeUndefined()
      // core data still loaded despite the secondary failure
      expect(mockStatusFetch).toHaveBeenCalledWith('request')
      expect(mockFetchForm).toHaveBeenCalledWith('request')
    })
  })
})
