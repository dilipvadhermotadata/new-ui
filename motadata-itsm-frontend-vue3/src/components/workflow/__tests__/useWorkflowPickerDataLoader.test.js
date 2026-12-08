import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetch = vi.fn().mockResolvedValue({})
const mockFetchCategories = vi.fn().mockResolvedValue({})
const mockFetchDepartments = vi.fn().mockResolvedValue({})
const mockFetchPriorities = vi.fn().mockResolvedValue({})
const mockFetchUrgencies = vi.fn().mockResolvedValue({})
const mockFetchImpact = vi.fn().mockResolvedValue({})
const mockFetchLocation = vi.fn().mockResolvedValue({})
const mockInitTechnicians = vi.fn().mockResolvedValue({})
const mockInitUserGroups = vi.fn().mockResolvedValue({})
const mockFetchSource = vi.fn().mockResolvedValue({})
const mockInitAssetTypes = vi.fn().mockResolvedValue({})
const mockInitCiTypes = vi.fn().mockResolvedValue({})
const mockInitCompany = vi.fn().mockResolvedValue({})
const mockFetchBusinessServices = vi.fn().mockResolvedValue({})
const mockFetchRiskTypes = vi.fn().mockResolvedValue({})
const mockFetchChangeTypes = vi.fn().mockResolvedValue({})
const mockFetchReasonTypes = vi.fn().mockResolvedValue({})
const mockFetchTaskType = vi.fn().mockResolvedValue({})

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    CONTRACT: 'contract',
    PROJECT: 'project',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))

vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockFetch }),
}))
vi.mock('@state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: mockFetchPriorities }),
}))
vi.mock('@/state/urgency', () => ({
  useUrgencyMethods: () => ({ fetchUrgencies: mockFetchUrgencies }),
}))
vi.mock('@state/impact/helpers', () => ({
  useImpactMethods: () => ({ fetchImpact: mockFetchImpact }),
}))
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: mockFetchCategories }),
}))
vi.mock('@/state/location', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInitTechnicians }),
}))
vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInitUserGroups }),
}))
vi.mock('@/state/department', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))
vi.mock('@/state/source', () => ({
  useSourceMethods: () => ({ fetchSource: mockFetchSource }),
}))
vi.mock('@/state/asset-type', () => ({
  useAssetTypeMethods: () => ({ initAssetTypes: mockInitAssetTypes }),
}))
vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: () => ({ initCiTypes: mockInitCiTypes }),
}))
vi.mock('@/state/company/helpers', () => ({
  useCompanyMethods: () => ({ initCompany: mockInitCompany }),
}))
vi.mock('@state/business-service/helpers', () => ({
  useBusinessServiceMethods: () => ({ fetchBusinessServices: mockFetchBusinessServices }),
}))
vi.mock('@state/risk-type/helpers', () => ({
  useRiskTypeMethods: () => ({ fetchRiskTypes: mockFetchRiskTypes }),
}))
vi.mock('@state/change-type/helpers', () => ({
  useChangeTypeMethods: () => ({ fetchChangeTypes: mockFetchChangeTypes }),
}))
vi.mock('@state/reason-type/helpers', () => ({
  useReasonTypeMethods: () => ({ fetchReasonTypes: mockFetchReasonTypes }),
}))
vi.mock('@/state/task/helpers', () => ({
  useTaskMethods: () => ({ fetchTaskType: mockFetchTaskType }),
}))

import { useWorkflowPickerDataLoader } from '../composables/useWorkflowPickerDataLoader'

describe('useWorkflowPickerDataLoader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns ensurePickerData, ensurePickerDataForActions, and isFetching', () => {
    const { ensurePickerData, ensurePickerDataForActions, isFetching } =
      useWorkflowPickerDataLoader()
    expect(typeof ensurePickerData).toBe('function')
    expect(typeof ensurePickerDataForActions).toBe('function')
    expect(isFetching.value).toBe(false)
  })

  it('ensurePickerData fetches status for a given module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'request')
    expect(mockFetch).toHaveBeenCalledWith('request')
  })

  it('ensurePickerData fetches priority (no module needed)', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['priority'], 'request')
    expect(mockFetchPriorities).toHaveBeenCalled()
  })

  it('ensurePickerData fetches urgency', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['urgency'], 'request')
    expect(mockFetchUrgencies).toHaveBeenCalled()
  })

  it('ensurePickerData fetches impact', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['impact'], 'request')
    expect(mockFetchImpact).toHaveBeenCalled()
  })

  it('ensurePickerData fetches category with module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['category'], 'problem')
    expect(mockFetchCategories).toHaveBeenCalledWith('problem')
  })

  it('ensurePickerData fetches location', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['location'], 'request')
    expect(mockFetchLocation).toHaveBeenCalled()
  })

  it('ensurePickerData fetches technician', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['technician'], 'request')
    expect(mockInitTechnicians).toHaveBeenCalled()
  })

  it('ensurePickerData fetches technicianGroup', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['technicianGroup'], 'request')
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('ensurePickerData fetches department with module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['department'], 'request')
    expect(mockFetchDepartments).toHaveBeenCalledWith('request')
  })

  it('ensurePickerData fetches source', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['source'], 'request')
    expect(mockFetchSource).toHaveBeenCalled()
  })

  it('ensurePickerData fetches assetType', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['assetType'], 'asset')
    expect(mockInitAssetTypes).toHaveBeenCalled()
  })

  it('ensurePickerData fetches ciType', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['ciType'], 'cmdb')
    expect(mockInitCiTypes).toHaveBeenCalled()
  })

  it('ensurePickerData fetches company', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['company'], 'request')
    expect(mockInitCompany).toHaveBeenCalled()
  })

  it('ensurePickerData fetches businessService', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['businessService'], 'request')
    expect(mockFetchBusinessServices).toHaveBeenCalled()
  })

  it('ensurePickerData fetches riskType', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['riskType'], 'change')
    expect(mockFetchRiskTypes).toHaveBeenCalled()
  })

  it('ensurePickerData fetches changeType', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['changeType'], 'change')
    expect(mockFetchChangeTypes).toHaveBeenCalled()
  })

  it('ensurePickerData fetches reasonType', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['reasonType'], 'change')
    expect(mockFetchReasonTypes).toHaveBeenCalled()
  })

  it('ensurePickerData fetches taskType', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['taskType'], 'task')
    expect(mockFetchTaskType).toHaveBeenCalled()
  })

  it('ensurePickerData fetches taskStatus using Constants.TASK', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['taskStatus'], 'request')
    expect(mockFetch).toHaveBeenCalledWith('task')
  })

  it('ensurePickerData fetches swCategory using Constants.ASSET_SOFTWARE', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['swCategory'], 'asset')
    expect(mockFetchCategories).toHaveBeenCalledWith('asset_software')
  })

  it('ensurePickerData handles change_implementor, change_manager, change_reviewer', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['change_implementor', 'change_manager', 'change_reviewer'], 'change')
    expect(mockInitTechnicians).toHaveBeenCalled()
  })

  it('ensurePickerData handles technician_group and requester_group aliases', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['technician_group', 'requester_group', 'requesterGroup'], 'request')
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('ensurePickerData does nothing for empty inputTypes', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData([], 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerData does nothing for null inputTypes', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(null, 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerData skips unknown inputTypes', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['unknownType'], 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerData resolves asset sub-module to parent asset module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'asset_hardware')
    expect(mockFetch).toHaveBeenCalledWith('asset')
  })

  it('ensurePickerData resolves asset_software sub-module to parent asset module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'asset_software')
    expect(mockFetch).toHaveBeenCalledWith('asset')
  })

  it('ensurePickerData handles multiple inputTypes in one call', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status', 'priority', 'urgency'], 'request')
    expect(mockFetch).toHaveBeenCalledWith('request')
    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchUrgencies).toHaveBeenCalled()
  })

  it('ensurePickerData does not duplicate concurrent fetches for same key', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    // Start first fetch (won't resolve until we await)
    let resolveFirst
    mockFetchPriorities.mockReturnValueOnce(new Promise((r) => { resolveFirst = r }))
    const p1 = ensurePickerData(['priority'], 'request')
    // Start second fetch while first is pending
    const p2 = ensurePickerData(['priority'], 'request')
    resolveFirst({})
    await p1
    await p2
    // Should only call once since second was de-duped
    expect(mockFetchPriorities).toHaveBeenCalledTimes(1)
  })

  it('isFetching becomes true during fetching and false after', async () => {
    const { ensurePickerData, isFetching } = useWorkflowPickerDataLoader()
    expect(isFetching.value).toBe(false)
    let resolveFn
    mockFetchPriorities.mockReturnValueOnce(new Promise((r) => { resolveFn = r }))
    const promise = ensurePickerData(['priority'], 'request')
    expect(isFetching.value).toBe(true)
    resolveFn({})
    await promise
    expect(isFetching.value).toBe(false)
  })

  it('ensurePickerDataForActions filters out dropdown/text/textarea/number', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    const actions = [
      { inputType: 'status' },
      { inputType: 'dropdown' },
      { inputType: 'text' },
      { inputType: 'textarea' },
      { inputType: 'number' },
      { inputType: 'priority' },
    ]
    await ensurePickerDataForActions(actions, 'request')
    expect(mockFetch).toHaveBeenCalledWith('request')
    expect(mockFetchPriorities).toHaveBeenCalled()
  })

  it('ensurePickerDataForActions handles null actions', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    await ensurePickerDataForActions(null, 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerDataForActions handles non-array actions', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    await ensurePickerDataForActions('not-an-array', 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerDataForActions deduplicates inputTypes', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    const actions = [
      { inputType: 'status' },
      { inputType: 'status' },
      { inputType: 'status' },
    ]
    await ensurePickerDataForActions(actions, 'request')
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('normalizeModuleName maps lowercase module names correctly', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'Problem')
    // Problem -> problem -> Constants.PROBLEM = 'problem'
    expect(mockFetch).toHaveBeenCalledWith('problem')
  })

  it('normalizeModuleName returns original if not in map', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'custom_module')
    expect(mockFetch).toHaveBeenCalledWith('custom_module')
  })

  it('normalizeModuleName handles null module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['priority'], null)
    expect(mockFetchPriorities).toHaveBeenCalled()
  })

  it('ensurePickerData handles fetcher errors gracefully', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    mockFetchPriorities.mockRejectedValueOnce(new Error('API error'))
    // Should not throw
    await ensurePickerData(['priority'], 'request')
    expect(mockFetchPriorities).toHaveBeenCalled()
  })

  it('ensurePickerDataForActions handles empty actions array', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    await ensurePickerDataForActions([], 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerDataForActions filters out number inputType', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    const actions = [
      { inputType: 'number' },
      { inputType: 'status' },
    ]
    await ensurePickerDataForActions(actions, 'request')
    expect(mockFetch).toHaveBeenCalledWith('request')
  })

  it('normalizeModuleName maps asset_non_it sub-module to asset for status', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'asset_non_it')
    expect(mockFetch).toHaveBeenCalledWith('asset')
  })

  it('normalizeModuleName maps asset_consumable sub-module to asset', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'asset_consumable')
    expect(mockFetch).toHaveBeenCalledWith('asset')
  })

  it('ensurePickerData fetches asset_movement status with its own module (not parent asset)', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['status'], 'asset_movement')
    expect(mockFetch).toHaveBeenCalledWith('asset_movement')
  })

  it('ensurePickerDataForActions handles actions without inputType', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    const actions = [
      { inputType: null },
      { inputType: undefined },
      {},
    ]
    await ensurePickerDataForActions(actions, 'request')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerData fetches category with asset_software for swCategory', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['swCategory'], 'request')
    expect(mockFetchCategories).toHaveBeenCalledWith('asset_software')
  })

  it('ensurePickerData fetches businessService without module', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['businessService'], 'request')
    expect(mockFetchBusinessServices).toHaveBeenCalled()
  })

  it('ensurePickerDataForActions filters out textarea inputType', async () => {
    const { ensurePickerDataForActions } = useWorkflowPickerDataLoader()
    const actions = [
      { inputType: 'textarea' },
      { inputType: 'text' },
      { inputType: 'dropdown' },
      { inputType: 'urgency' },
    ]
    await ensurePickerDataForActions(actions, 'request')
    expect(mockFetchUrgencies).toHaveBeenCalled()
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('ensurePickerData resolves Project module name', async () => {
    const { ensurePickerData } = useWorkflowPickerDataLoader()
    await ensurePickerData(['priority'], 'project')
    expect(mockFetchPriorities).toHaveBeenCalled()
  })
})
