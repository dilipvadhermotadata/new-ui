import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/impact/helpers', () => ({
  useImpactMethods: () => ({ fetchImpact: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/urgency/helpers', () => ({
  useUrgencyMethods: () => ({ fetchUrgencies: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/location/helpers', () => ({
  useLocationMethods: () => ({ fetchLocation: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({
    fetchTechnicianGroups: vi.fn().mockResolvedValue([]),
    fetchRequesterGroups: vi.fn().mockResolvedValue([]),
  }),
}))

vi.mock('@/state/asset-type', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/company/helpers', () => ({
  useCompanyMethods: () => ({ fetchCompany: vi.fn().mockResolvedValue([]) }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: vi.fn().mockResolvedValue([]) }),
}))

const mockFetchCurrency = vi.fn().mockResolvedValue([])
vi.mock('@/state/currency', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: mockFetchCurrency }),
}))

const mockSetCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
  }),
}))

vi.mock('@/modules/service-catalog/config', () => ({
  default: {
    routeNamePrefix: 'service-catalog',
  },
}))

import { useInitServiceCatalogModule } from '../useInitServiceCatalogModule.js'

describe('useInitServiceCatalogModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns a function', () => {
    const result = useInitServiceCatalogModule()
    expect(typeof result).toBe('function')
  })

  it('does nothing when moduleName is not provided', async () => {
    const initModule = useInitServiceCatalogModule()
    await initModule()
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('does nothing when moduleName is empty string', async () => {
    const initModule = useInitServiceCatalogModule()
    await initModule('')
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('sets current module when moduleName is provided', async () => {
    const initModule = useInitServiceCatalogModule()
    await initModule('service_catalog')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('service-catalog')
  })

  it('resolves successfully with valid moduleName', async () => {
    const initModule = useInitServiceCatalogModule()
    await expect(initModule('service_catalog')).resolves.toBeUndefined()
  })

  it('preloads currency options alongside other reference data', async () => {
    const initModule = useInitServiceCatalogModule()
    await initModule('service_catalog')
    expect(mockFetchCurrency).toHaveBeenCalledTimes(1)
  })
})
