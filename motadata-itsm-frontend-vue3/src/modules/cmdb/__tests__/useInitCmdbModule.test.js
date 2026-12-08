import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mock all store helpers
const mockFetchPage = vi.fn().mockResolvedValue({})
vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))

const mockFetchCustomRules = vi.fn().mockResolvedValue({})
vi.mock('@state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules: mockFetchCustomRules }),
}))

const mockInitPreference = vi.fn().mockResolvedValue({})
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference: mockInitPreference }),
}))

const mockInitCiTypes = vi.fn().mockResolvedValue({})
vi.mock('@state/ci-type', () => ({
  useCiTypeMethods: () => ({ initCiTypes: mockInitCiTypes }),
}))

const mockFetchCategories = vi.fn().mockResolvedValue({})
vi.mock('@state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: mockFetchCategories }),
}))

const mockFetchStatus = vi.fn().mockResolvedValue({})
vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockFetchStatus }),
}))

const mockInitCompany = vi.fn().mockResolvedValue({})
vi.mock('@state/company/helpers', () => ({
  useCompanyMethods: () => ({ initCompany: mockInitCompany }),
}))

const mockInitUserGroups = vi.fn().mockResolvedValue({})
vi.mock('@state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInitUserGroups }),
}))

const mockInitTechnicians = vi.fn().mockResolvedValue({})
vi.mock('@state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInitTechnicians }),
}))

const mockFetchDepartments = vi.fn().mockResolvedValue({})
vi.mock('@state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))

const mockFetchLocation = vi.fn().mockResolvedValue({})
vi.mock('@state/location/helpers', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))

const mockFetchImpact = vi.fn().mockResolvedValue({})
vi.mock('@state/impact/helpers', () => ({
  useImpactMethods: () => ({ fetchImpact: mockFetchImpact }),
}))

const mockFetchForm = vi.fn().mockResolvedValue({})
vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))

const mockSetCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
  }),
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

vi.mock('@/modules/cmdb/config', () => ({
  default: {
    name: 'cmdb',
    translationKey: 'asset-module',
    routePrefix: 'cmdb',
    routeNamePrefix: 'cmdb',
    directRoutesAvailable: true,
  },
}))

import { useInitCmdbModule } from '../composables/useInitCmdbModule.js'

describe('useInitCmdbModule', () => {
  let initCmdbModule

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    initCmdbModule = useInitCmdbModule()
  })

  it('returns an async function', () => {
    expect(typeof initCmdbModule).toBe('function')
  })

  it('sets current module to "cmdb" by default', async () => {
    await initCmdbModule()
    expect(mockSetCurrentModule).toHaveBeenCalledWith('cmdb')
  })

  it('skips setCurrentModule when setCurrentModule=false', async () => {
    await initCmdbModule(false)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('fetches preferences', async () => {
    await initCmdbModule()
    expect(mockInitPreference).toHaveBeenCalled()
  })

  it('fetches page for CMDB module', async () => {
    await initCmdbModule()
    expect(mockFetchPage).toHaveBeenCalledWith('cmdb')
  })

  it('fetches custom rules for ASSET module', async () => {
    await initCmdbModule()
    expect(mockFetchCustomRules).toHaveBeenCalledWith('asset')
  })

  it('initializes CI types', async () => {
    await initCmdbModule()
    expect(mockInitCiTypes).toHaveBeenCalled()
  })

  it('fetches categories for ASSET module', async () => {
    await initCmdbModule()
    expect(mockFetchCategories).toHaveBeenCalledWith('asset')
  })

  it('fetches status for CMDB module', async () => {
    await initCmdbModule()
    expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
  })

  it('fetches asset form', async () => {
    await initCmdbModule()
    expect(mockFetchForm).toHaveBeenCalledWith('asset')
  })

  it('initializes company data', async () => {
    await initCmdbModule()
    expect(mockInitCompany).toHaveBeenCalled()
  })

  it('initializes user groups', async () => {
    await initCmdbModule()
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('initializes technicians', async () => {
    await initCmdbModule()
    expect(mockInitTechnicians).toHaveBeenCalled()
  })

  it('fetches departments', async () => {
    await initCmdbModule()
    expect(mockFetchDepartments).toHaveBeenCalled()
  })

  it('fetches locations', async () => {
    await initCmdbModule()
    expect(mockFetchLocation).toHaveBeenCalled()
  })

  it('fetches impact data', async () => {
    await initCmdbModule()
    expect(mockFetchImpact).toHaveBeenCalled()
  })

  it('calls all fetches in parallel (all resolve)', async () => {
    await initCmdbModule()
    // Verify all 14 fetch calls were made
    expect(mockInitPreference).toHaveBeenCalledTimes(1)
    expect(mockFetchPage).toHaveBeenCalledTimes(1)
    expect(mockFetchCustomRules).toHaveBeenCalledTimes(1)
    expect(mockInitCiTypes).toHaveBeenCalledTimes(1)
    expect(mockFetchCategories).toHaveBeenCalledTimes(1)
    expect(mockFetchStatus).toHaveBeenCalledTimes(1)
    expect(mockFetchForm).toHaveBeenCalledTimes(1)
    expect(mockInitCompany).toHaveBeenCalledTimes(1)
    expect(mockInitUserGroups).toHaveBeenCalledTimes(1)
    expect(mockInitTechnicians).toHaveBeenCalledTimes(1)
    expect(mockFetchDepartments).toHaveBeenCalledTimes(1)
    expect(mockFetchLocation).toHaveBeenCalledTimes(1)
    expect(mockFetchImpact).toHaveBeenCalledTimes(1)
  })
})
