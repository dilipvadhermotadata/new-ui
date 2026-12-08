import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/constants', () => ({
  default: { ASSET_MOVEMENT: 'asset_movement' },
}))

// Data-backed computeds default to "already loaded" so only the software-type
// branch under test decides whether its fetch runs.
const softwareTypes = ref([{ id: 1 }])
const fetchSoftwareType = vi.fn().mockResolvedValue([])
const currencyIdOptions = ref([{ id: 1 }])
const fetchCurrency = vi.fn().mockResolvedValue([])

const loaded = (key) => ({ [key]: ref([{ id: 1 }]) })

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => loaded('assetTypes'),
  useAssetTypeMethods: () => ({ fetchAssetTypes: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => loaded('ciTypes'),
  useCiTypeMethods: () => ({ fetchCiTypes: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => loaded('assetStatus'),
  useStatusMethods: () => ({ fetchAssetStatus: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({
    fetchAssetForm: vi.fn().mockResolvedValue({}),
    fetchProductForm: vi.fn().mockResolvedValue({}),
    fetchForm: vi.fn().mockResolvedValue({}),
  }),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationComputed: () => loaded('locations'),
  useLocationMethods: () => ({ fetchLocation: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/department/helpers', () => ({
  useDepartmentComputed: () => loaded('departments'),
  useDepartmentMethods: () => ({ fetchDepartments: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/company/helpers', () => ({
  useCompanyComputed: () => loaded('companiesOptions'),
  useCompanyMethods: () => ({ initCompany: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/impact/helpers', () => ({
  useImpactComputed: () => loaded('impacts'),
  useImpactMethods: () => ({ initImpacts: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeComputed: () => ({ softwareTypes }),
  useSoftwareTypeMethods: () => ({ fetchSoftwareType }),
}))
vi.mock('@/state/currency/helpers', () => ({
  useCurrencyComputed: () => ({ currencyIdOptions }),
  useCurrencyMethods: () => ({ fetchCurrency }),
}))

import { useInitAssetManagement } from '../useInitAssetManagement'

describe('useInitAssetManagement — software type fetch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currencyIdOptions.value = [{ id: 1 }]
  })

  it('fetches software types when store is empty', async () => {
    softwareTypes.value = []
    await useInitAssetManagement()()
    expect(fetchSoftwareType).toHaveBeenCalledTimes(1)
  })

  it('fetches software types when store is null', async () => {
    softwareTypes.value = null
    await useInitAssetManagement()()
    expect(fetchSoftwareType).toHaveBeenCalledTimes(1)
  })

  it('skips fetch when software types already loaded', async () => {
    softwareTypes.value = [{ id: 1 }]
    await useInitAssetManagement()()
    expect(fetchSoftwareType).not.toHaveBeenCalled()
  })
})

describe('useInitAssetManagement — currency fetch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    softwareTypes.value = [{ id: 1 }]
  })

  it('fetches currency options when store is empty', async () => {
    currencyIdOptions.value = []
    await useInitAssetManagement()()
    expect(fetchCurrency).toHaveBeenCalledTimes(1)
  })

  it('fetches currency options when store is null', async () => {
    currencyIdOptions.value = null
    await useInitAssetManagement()()
    expect(fetchCurrency).toHaveBeenCalledTimes(1)
  })

  it('skips fetch when currency options already loaded', async () => {
    currencyIdOptions.value = [{ id: 1 }]
    await useInitAssetManagement()()
    expect(fetchCurrency).not.toHaveBeenCalled()
  })
})
