import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetchPage = vi.fn().mockResolvedValue()
const mockInitPreference = vi.fn().mockResolvedValue()
const mockFetchStatus = vi.fn().mockResolvedValue()
const mockInitTechnicians = vi.fn().mockResolvedValue()
const mockInitCompany = vi.fn().mockResolvedValue()
const mockFetchCurrency = vi.fn().mockResolvedValue()
const mockFetchTechnicianGroups = vi.fn().mockResolvedValue()
const mockFetchRequesterGroups = vi.fn().mockResolvedValue()
const mockInitAssetTypes = vi.fn().mockResolvedValue()
const mockFetchCustomRules = vi.fn().mockResolvedValue()
const mockFetchForm = vi.fn().mockResolvedValue()
const mockSetCurrentModule = vi.fn()

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockFetchStatus }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference: mockInitPreference }),
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInitTechnicians }),
}))

vi.mock('@state/company/helpers', () => ({
  useCompanyMethods: () => ({ initCompany: mockInitCompany }),
}))

vi.mock('@/state/currency', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: mockFetchCurrency }),
}))

vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ initAssetTypes: mockInitAssetTypes }),
}))

vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({
    fetchTechnicianGroups: mockFetchTechnicianGroups,
    fetchRequesterGroups: mockFetchRequesterGroups,
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({
    fetchCustomRules: mockFetchCustomRules,
  }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

vi.mock('@/modules/purchase/config', () => ({
  default: { routeNamePrefix: 'purchase' },
}))

import { useInitPurchaseModule } from '../useInitPurchaseModule.js'

describe('useInitPurchaseModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchPage.mockResolvedValue()
    mockInitPreference.mockResolvedValue()
    mockFetchStatus.mockResolvedValue()
    mockInitTechnicians.mockResolvedValue()
    mockInitCompany.mockResolvedValue()
    mockFetchCurrency.mockResolvedValue()
    mockFetchTechnicianGroups.mockResolvedValue()
    mockFetchRequesterGroups.mockResolvedValue()
    mockInitAssetTypes.mockResolvedValue()
    mockFetchCustomRules.mockResolvedValue()
    mockFetchForm.mockResolvedValue()
  })

  it('returns a function', () => {
    const initPurchaseModule = useInitPurchaseModule()
    expect(typeof initPurchaseModule).toBe('function')
  })

  it('does nothing when moduleName is falsy', async () => {
    const initPurchaseModule = useInitPurchaseModule()
    await initPurchaseModule(null)
    expect(mockFetchPage).not.toHaveBeenCalled()
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('calls setCurrentModule when setCurrentModule is true (default)', async () => {
    const initPurchaseModule = useInitPurchaseModule()
    await initPurchaseModule('purchase')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('purchase')
  })

  it('does not call setCurrentModule when setCurrentModule is false', async () => {
    const initPurchaseModule = useInitPurchaseModule()
    await initPurchaseModule('purchase', false)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('calls all 11 initialization methods', async () => {
    const initPurchaseModule = useInitPurchaseModule()
    await initPurchaseModule('purchase')
    expect(mockFetchPage).toHaveBeenCalledWith('purchase')
    expect(mockInitPreference).toHaveBeenCalled()
    expect(mockFetchStatus).toHaveBeenCalledWith('purchase')
    expect(mockInitTechnicians).toHaveBeenCalled()
    expect(mockInitCompany).toHaveBeenCalled()
    expect(mockFetchCurrency).toHaveBeenCalled()
    expect(mockFetchTechnicianGroups).toHaveBeenCalled()
    expect(mockFetchRequesterGroups).toHaveBeenCalled()
    expect(mockInitAssetTypes).toHaveBeenCalled()
    expect(mockFetchCustomRules).toHaveBeenCalledWith('purchase')
    expect(mockFetchForm).toHaveBeenCalledWith('purchase')
  })
})
