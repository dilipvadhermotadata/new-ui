import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

const mockFetchAssetTypes = vi.fn().mockResolvedValue([])
const mockFetchCiTypes = vi.fn().mockResolvedValue([])
const mockFetchAssetStatus = vi.fn().mockResolvedValue([])
const mockFetchAssetForm = vi.fn().mockResolvedValue({})
const mockFetchProductForm = vi.fn().mockResolvedValue({})
const mockFetchForm = vi.fn().mockResolvedValue({})
const mockFetchLocation = vi.fn().mockResolvedValue([])
const mockFetchDepartments = vi.fn().mockResolvedValue([])
const mockInitCompany = vi.fn().mockResolvedValue([])
const mockInitTechnicians = vi.fn().mockResolvedValue([])

const mockAssetTypes = ref([])
const mockCiTypes = ref([])
const mockAssetStatus = ref([])
const mockLocations = ref([])
const mockDepartments = ref([])
const mockCompaniesOptions = ref([])

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({ assetTypes: mockAssetTypes })),
  useAssetTypeMethods: vi.fn(() => ({ fetchAssetTypes: mockFetchAssetTypes })),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({ ciTypes: mockCiTypes })),
  useCiTypeMethods: vi.fn(() => ({ fetchCiTypes: mockFetchCiTypes })),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: vi.fn(() => ({ assetStatus: mockAssetStatus })),
  useStatusMethods: vi.fn(() => ({ fetchAssetStatus: mockFetchAssetStatus })),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({
    fetchAssetForm: mockFetchAssetForm,
    fetchProductForm: mockFetchProductForm,
    fetchForm: mockFetchForm,
  })),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationComputed: vi.fn(() => ({ locations: mockLocations })),
  useLocationMethods: vi.fn(() => ({ fetchLocation: mockFetchLocation })),
}))
vi.mock('@/state/department/helpers', () => ({
  useDepartmentComputed: vi.fn(() => ({ departments: mockDepartments })),
  useDepartmentMethods: vi.fn(() => ({ fetchDepartments: mockFetchDepartments })),
}))
vi.mock('@/state/company/helpers', () => ({
  useCompanyComputed: vi.fn(() => ({ companiesOptions: mockCompaniesOptions })),
  useCompanyMethods: vi.fn(() => ({ initCompany: mockInitCompany })),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: vi.fn(() => ({ initTechnicians: mockInitTechnicians })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET_MOVEMENT: 'asset_movement' },
}))

import { useInitAssetManagement } from '../../composables/useInitAssetManagement'

describe('useInitAssetManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAssetTypes.value = []
    mockCiTypes.value = []
    mockAssetStatus.value = []
    mockLocations.value = []
    mockDepartments.value = []
    mockCompaniesOptions.value = []
  })

  it('returns an async function', () => {
    const fn = useInitAssetManagement()
    expect(typeof fn).toBe('function')
  })

  it('fetches asset types when store is empty', async () => {
    mockAssetTypes.value = []
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchAssetTypes).toHaveBeenCalled()
  })

  it('skips asset types fetch when already loaded', async () => {
    mockAssetTypes.value = [{ id: 1 }]
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchAssetTypes).not.toHaveBeenCalled()
  })

  it('fetches CI types when store is empty', async () => {
    mockCiTypes.value = []
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchCiTypes).toHaveBeenCalled()
  })

  it('skips CI types fetch when already loaded', async () => {
    mockCiTypes.value = [{ id: 1 }]
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchCiTypes).not.toHaveBeenCalled()
  })

  it('fetches asset status when store is empty', async () => {
    mockAssetStatus.value = []
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchAssetStatus).toHaveBeenCalled()
  })

  it('always fetches asset form with force', async () => {
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchAssetForm).toHaveBeenCalledWith({ force: true })
  })

  it('always fetches product form with force', async () => {
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchProductForm).toHaveBeenCalledWith({ force: true })
  })

  it('always fetches ASSET_MOVEMENT form with force', async () => {
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchForm).toHaveBeenCalledWith('asset_movement', { force: true })
  })

  it('fetches location when store is empty', async () => {
    mockLocations.value = []
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchLocation).toHaveBeenCalled()
  })

  it('skips location fetch when already loaded', async () => {
    mockLocations.value = [{ id: 1 }]
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchLocation).not.toHaveBeenCalled()
  })

  it('fetches departments when store is empty', async () => {
    mockDepartments.value = []
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchDepartments).toHaveBeenCalled()
  })

  it('skips departments fetch when already loaded', async () => {
    mockDepartments.value = [{ id: 1 }]
    const init = useInitAssetManagement()
    await init()
    expect(mockFetchDepartments).not.toHaveBeenCalled()
  })

  it('always initializes technicians', async () => {
    const init = useInitAssetManagement()
    await init()
    expect(mockInitTechnicians).toHaveBeenCalled()
  })

  it('initializes company when store is empty', async () => {
    mockCompaniesOptions.value = []
    const init = useInitAssetManagement()
    await init()
    expect(mockInitCompany).toHaveBeenCalled()
  })

  it('skips company init when already loaded', async () => {
    mockCompaniesOptions.value = [{ id: 1 }]
    const init = useInitAssetManagement()
    await init()
    expect(mockInitCompany).not.toHaveBeenCalled()
  })
})
