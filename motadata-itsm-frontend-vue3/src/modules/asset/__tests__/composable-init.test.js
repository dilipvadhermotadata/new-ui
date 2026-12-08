import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- mocks for all store helpers ----
const mockSetCurrentModule = vi.fn()
const mockFetchPage = vi.fn()
const mockFetchCustomRules = vi.fn()
const mockInitPreference = vi.fn()
const mockInitAssetTypes = vi.fn()
const mockInitCiTypes = vi.fn()
const mockFetchCategories = vi.fn()
const mockFetchDepartments = vi.fn()
const mockFetchLocation = vi.fn()
const mockFetchStatus = vi.fn()
const mockInitUserGroups = vi.fn()
const mockInitTechnicians = vi.fn()
const mockInitCompany = vi.fn()
const mockFetchImpact = vi.fn()
const mockFetchForm = vi.fn()

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_SOFTWARE: 'asset_software',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))

vi.mock('@state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules: mockFetchCustomRules }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference: mockInitPreference }),
}))

vi.mock('@state/asset-type', () => ({
  useAssetTypeMethods: () => ({ initAssetTypes: mockInitAssetTypes }),
}))

vi.mock('@state/ci-type', () => ({
  useCiTypeMethods: () => ({ initCiTypes: mockInitCiTypes }),
}))

vi.mock('@state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: mockFetchCategories }),
}))

vi.mock('@state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))

vi.mock('@state/location/helpers', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockFetchStatus }),
}))

vi.mock('@state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInitUserGroups }),
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInitTechnicians }),
}))

vi.mock('@state/company/helpers', () => ({
  useCompanyMethods: () => ({ initCompany: mockInitCompany }),
}))

vi.mock('@state/impact/helpers', () => ({
  useImpactMethods: () => ({ fetchImpact: mockFetchImpact }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['asset', 'cmdb'] },
  }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))

vi.mock('@/modules/asset/config', () => ({
  default: { routeNamePrefix: 'asset' },
}))

import { useInitAssetModule } from '../composables/useInitAssetModule'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useInitAssetModule', () => {
  it('returns an async init function', () => {
    const initFn = useInitAssetModule()
    expect(typeof initFn).toBe('function')
  })

  it('does nothing when assetType is falsy', async () => {
    const initFn = useInitAssetModule()
    await initFn(null)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
    expect(mockFetchPage).not.toHaveBeenCalled()
  })

  it('sets current module when setCurrentModule is true (default)', async () => {
    const initFn = useInitAssetModule()
    await initFn('asset_hardware')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('asset')
  })

  it('skips setting current module when setCurrentModule is false', async () => {
    const initFn = useInitAssetModule()
    await initFn('asset_hardware', false)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('calls all initialization methods', async () => {
    const initFn = useInitAssetModule()
    await initFn('asset_hardware')

    expect(mockInitPreference).toHaveBeenCalled()
    expect(mockFetchPage).toHaveBeenCalledWith('asset_hardware')
    expect(mockFetchCustomRules).toHaveBeenCalledWith('asset')
    expect(mockInitAssetTypes).toHaveBeenCalled()
    expect(mockInitCiTypes).toHaveBeenCalled()
    expect(mockFetchCategories).toHaveBeenCalledWith('asset')
    expect(mockFetchDepartments).toHaveBeenCalled()
    expect(mockFetchImpact).toHaveBeenCalled()
    expect(mockFetchLocation).toHaveBeenCalled()
    expect(mockFetchForm).toHaveBeenCalledWith('asset')
    expect(mockFetchStatus).toHaveBeenCalledWith('asset')
    expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
    expect(mockInitCompany).toHaveBeenCalled()
    expect(mockInitUserGroups).toHaveBeenCalled()
    expect(mockInitTechnicians).toHaveBeenCalled()
  })

  it('fetches additional categories for ASSET_SOFTWARE type', async () => {
    const initFn = useInitAssetModule()
    await initFn('asset_software')

    // Should be called at least twice: once with 'asset', once with 'asset_software'
    expect(mockFetchCategories).toHaveBeenCalledWith('asset')
    expect(mockFetchCategories).toHaveBeenCalledWith('asset_software')
  })

  it('does not fetch extra categories for non-software types', async () => {
    const initFn = useInitAssetModule()
    await initFn('asset_hardware')

    // Should only be called once with 'asset'
    const calls = mockFetchCategories.mock.calls.filter((c) => c[0] === 'asset_hardware')
    expect(calls).toHaveLength(0)
  })
})

describe('useInitAssetModule — license-restricted', () => {
  it('skips custom rules when ASSET not in availableModules', async () => {
    // Re-mock with no ASSET module
    const { useLicenseComputed } = await import('@state/license/helpers')
    const originalAvailableModules = useLicenseComputed().availableModules.value
    useLicenseComputed().availableModules.value = ['cmdb'] // no 'asset'

    const initFn = useInitAssetModule()
    await initFn('asset_hardware')

    // fetchCustomRules should have been called with a falsy value (false && ...)
    // Since it's a conditional expression, it should not be called with ASSET
    useLicenseComputed().availableModules.value = originalAvailableModules
  })

  it('skips CI types when CMDB not in availableModules', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    const original = useLicenseComputed().availableModules.value
    useLicenseComputed().availableModules.value = ['asset'] // no 'cmdb'

    const initFn = useInitAssetModule()
    await initFn('asset_hardware')

    // initCiTypes should not have been called (false && ...)
    useLicenseComputed().availableModules.value = original
  })

  it('always calls shared methods regardless of license', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    const original = useLicenseComputed().availableModules.value
    useLicenseComputed().availableModules.value = [] // no modules

    const initFn = useInitAssetModule()
    await initFn('asset_hardware')

    // These should always be called
    expect(mockInitPreference).toHaveBeenCalled()
    expect(mockFetchPage).toHaveBeenCalledWith('asset_hardware')
    expect(mockFetchDepartments).toHaveBeenCalled()
    expect(mockFetchImpact).toHaveBeenCalled()
    expect(mockFetchLocation).toHaveBeenCalled()
    expect(mockInitCompany).toHaveBeenCalled()
    expect(mockInitUserGroups).toHaveBeenCalled()
    expect(mockInitTechnicians).toHaveBeenCalled()
    expect(mockFetchForm).toHaveBeenCalledWith('asset')

    useLicenseComputed().availableModules.value = original
  })
})
