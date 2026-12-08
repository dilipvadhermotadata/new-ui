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
const mockFetchDepartments = vi.fn().mockResolvedValue([])
const mockFetchLocation = vi.fn().mockResolvedValue([])
const mockInitTechnicians = vi.fn().mockResolvedValue([])
const mockInitUserGroups = vi.fn().mockResolvedValue([])
const mockInitCompany = vi.fn().mockResolvedValue([])
const mockFetchImpact = vi.fn().mockResolvedValue([])
const mockFetchForm = vi.fn().mockResolvedValue({})
const mockFetchStatus = vi.fn().mockResolvedValue([])
const mockFetchCategories = vi.fn().mockResolvedValue([])
const mockInitAssetTypes = vi.fn().mockResolvedValue([])
const mockInitCiTypes = vi.fn().mockResolvedValue([])
const mockFetchPriorities = vi.fn().mockResolvedValue([])
const mockFetchUrgencies = vi.fn().mockResolvedValue([])

vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: vi.fn(() => ({ fetchDepartments: mockFetchDepartments })),
  useDepartmentComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationMethods: vi.fn(() => ({ fetchLocation: mockFetchLocation })),
  useLocationComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: vi.fn(() => ({ initTechnicians: mockInitTechnicians })),
  useTechnicianComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: vi.fn(() => ({ initUserGroups: mockInitUserGroups })),
  useUserGroupComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/company/helpers', () => ({
  useCompanyMethods: vi.fn(() => ({ initCompany: mockInitCompany })),
  useCompanyComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/impact/helpers', () => ({
  useImpactMethods: vi.fn(() => ({ fetchImpact: mockFetchImpact })),
  useImpactComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({ fetchForm: mockFetchForm })),
  useFormComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({ fetch: mockFetchStatus })),
  useStatusComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: vi.fn(() => ({ fetchCategories: mockFetchCategories })),
  useCategoryComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/asset-type', () => ({
  useAssetTypeMethods: vi.fn(() => ({ initAssetTypes: mockInitAssetTypes })),
  useAssetTypeComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: vi.fn(() => ({ initCiTypes: mockInitCiTypes })),
  useCiTypeComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: vi.fn(() => ({ fetchPriorities: mockFetchPriorities })),
  usePriorityComputed: vi.fn(() => ({})),
}))
vi.mock('@/state/urgency/helpers', () => ({
  useUrgencyMethods: vi.fn(() => ({ fetchUrgencies: mockFetchUrgencies })),
  useUrgencyComputed: vi.fn(() => ({})),
}))

import { useInitFormStores } from '../useInitFormStores'

describe('useInitFormStores', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns a function', () => {
    const initFormStores = useInitFormStores()
    expect(typeof initFormStores).toBe('function')
  })

  it('warns and returns early when no moduleName provided', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const initFormStores = useInitFormStores()
    await initFormStores()
    expect(spy).toHaveBeenCalledWith('[useInitFormStores] No moduleName provided')
    expect(mockFetchDepartments).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('fetches common stores for any module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('request')

    expect(mockFetchDepartments).toHaveBeenCalled()
    expect(mockFetchLocation).toHaveBeenCalled()
    expect(mockInitTechnicians).toHaveBeenCalled()
    expect(mockInitUserGroups).toHaveBeenCalled()
    expect(mockInitCompany).toHaveBeenCalled()
    expect(mockFetchImpact).toHaveBeenCalled()
    expect(mockFetchForm).toHaveBeenCalledWith('request')
  })

  it('fetches status and categories for the module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('request')

    expect(mockFetchStatus).toHaveBeenCalledWith('request')
    expect(mockFetchCategories).toHaveBeenCalledWith('request')
  })

  // TFS-49028: /task/category returns 400 — task has no category hierarchy
  it('does NOT fetch categories for task module but still fetches its status and form', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('task')

    expect(mockFetchCategories).not.toHaveBeenCalled()
    expect(mockFetchStatus).toHaveBeenCalledWith('task')
    expect(mockFetchForm).toHaveBeenCalledWith('task')
  })

  it.each(['request', 'problem', 'change', 'asset'])(
    'still fetches categories for %s module',
    async (moduleName) => {
      const initFormStores = useInitFormStores()
      await initFormStores(moduleName)

      expect(mockFetchCategories).toHaveBeenCalledWith(moduleName)
    }
  )

  it('fetches priority and urgency for ticket modules (request)', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('request')

    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchUrgencies).toHaveBeenCalled()
  })

  it('fetches priority and urgency for problem module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('problem')

    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchUrgencies).toHaveBeenCalled()
  })

  it('fetches priority and urgency for change module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('change')

    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchUrgencies).toHaveBeenCalled()
  })

  it('fetches priority and urgency for task module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('task')

    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchUrgencies).toHaveBeenCalled()
  })

  it('fetches asset types and CI types for asset module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('asset')

    expect(mockInitAssetTypes).toHaveBeenCalled()
    expect(mockInitCiTypes).toHaveBeenCalled()
  })

  it('fetches CMDB statuses for asset module (non-CMDB)', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('asset')

    // Should fetch status for both 'asset' and 'cmdb'
    expect(mockFetchStatus).toHaveBeenCalledWith('asset')
    expect(mockFetchStatus).toHaveBeenCalledWith('cmdb')
  })

  it('does NOT fetch extra CMDB status when module is already CMDB', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('cmdb')

    expect(mockInitAssetTypes).toHaveBeenCalled()
    expect(mockInitCiTypes).toHaveBeenCalled()
    // Should only fetch 'cmdb' status once, not twice
    const cmdbCalls = mockFetchStatus.mock.calls.filter((call) => call[0] === 'cmdb')
    expect(cmdbCalls.length).toBe(1)
  })

  it('does NOT fetch priority/urgency for non-ticket modules', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('asset')

    expect(mockFetchPriorities).not.toHaveBeenCalled()
    expect(mockFetchUrgencies).not.toHaveBeenCalled()
  })

  it('does NOT fetch asset types for non-asset modules', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('request')

    expect(mockInitAssetTypes).not.toHaveBeenCalled()
    expect(mockInitCiTypes).not.toHaveBeenCalled()
  })
})
