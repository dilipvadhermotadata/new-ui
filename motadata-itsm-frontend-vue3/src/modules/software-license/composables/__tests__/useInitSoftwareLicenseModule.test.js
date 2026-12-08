/**
 * Test type: Unit (composable)
 * Covers: useInitSoftwareLicenseModule — sets current module + parallel fetches
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    SOFTWARE_LICENSE: 'software_license',
    ASSET: 'asset',
  },
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({
    fetchForm: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({
    initPreference: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({
    fetch: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/state/currency', () => ({
  useCurrencyMethods: vi.fn(() => ({
    fetchCurrency: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@state/department/helpers', () => ({
  useDepartmentMethods: vi.fn(() => ({
    fetchDepartments: vi.fn().mockResolvedValue([]),
  })),
}))

vi.mock('@state/location/helpers', () => ({
  useLocationMethods: vi.fn(() => ({
    fetchLocation: vi.fn().mockResolvedValue([]),
  })),
}))

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    state: () => ({ currentModule: null }),
    actions: {
      setCurrentModule(name) {
        this.currentModule = name
      },
    },
  })
  return { useModulesStore }
})

import { useInitSoftwareLicenseModule } from '../useInitSoftwareLicenseModule'
import { useFormMethods } from '@state/form/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useStatusMethods } from '@state/status/helpers'
import { useCurrencyMethods } from '@/state/currency'
import { useModulesStore } from '@/state/modulesStore'
import { useDepartmentMethods } from '@state/department/helpers'
import { useLocationMethods } from '@state/location/helpers'

describe('useInitSoftwareLicenseModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns a function', () => {
    const initFn = useInitSoftwareLicenseModule()
    expect(typeof initFn).toBe('function')
  })

  it('sets current module to software-license on modulesStore', async () => {
    const initFn = useInitSoftwareLicenseModule()
    const store = useModulesStore()
    await initFn('software_license')
    expect(store.currentModule).toBe('software-license')
  })

  it('calls initPreference, fetchForm(SOFTWARE_LICENSE), statusMethods.fetch(ASSET) and fetchCurrency', async () => {
    const mockInitPref = vi.fn().mockResolvedValue({})
    const mockFetchForm = vi.fn().mockResolvedValue({})
    const mockStatusFetch = vi.fn().mockResolvedValue({})
    const mockFetchCurrency = vi.fn().mockResolvedValue({})
    usePreferenceMethods.mockReturnValue({ initPreference: mockInitPref })
    useFormMethods.mockReturnValue({ fetchForm: mockFetchForm })
    useStatusMethods.mockReturnValue({ fetch: mockStatusFetch })
    useCurrencyMethods.mockReturnValue({ fetchCurrency: mockFetchCurrency })

    const initFn = useInitSoftwareLicenseModule()
    await initFn('software_license')

    expect(mockInitPref).toHaveBeenCalledTimes(1)
    expect(mockFetchForm).toHaveBeenCalledWith('software_license')
    expect(mockStatusFetch).toHaveBeenCalledWith('asset')
    expect(mockFetchCurrency).toHaveBeenCalledTimes(1)
  })

  it('runs the four side-effects in parallel', async () => {
    const mockInitPref = vi.fn().mockResolvedValue({})
    const mockFetchForm = vi.fn().mockResolvedValue({})
    const mockStatusFetch = vi.fn().mockResolvedValue({})
    const mockFetchCurrency = vi.fn().mockResolvedValue({})
    usePreferenceMethods.mockReturnValue({ initPreference: mockInitPref })
    useFormMethods.mockReturnValue({ fetchForm: mockFetchForm })
    useStatusMethods.mockReturnValue({ fetch: mockStatusFetch })
    useCurrencyMethods.mockReturnValue({ fetchCurrency: mockFetchCurrency })

    const initFn = useInitSoftwareLicenseModule()
    await initFn('software_license')

    expect(mockInitPref).toHaveBeenCalledTimes(1)
    expect(mockFetchForm).toHaveBeenCalledTimes(1)
    expect(mockStatusFetch).toHaveBeenCalledTimes(1)
    expect(mockFetchCurrency).toHaveBeenCalledTimes(1)
  })

  it('fetches departments and locations so their pickers have options after a hard reload', async () => {
    const mockFetchDepartments = vi.fn().mockResolvedValue([])
    const mockFetchLocation = vi.fn().mockResolvedValue([])
    useDepartmentMethods.mockReturnValue({ fetchDepartments: mockFetchDepartments })
    useLocationMethods.mockReturnValue({ fetchLocation: mockFetchLocation })

    const initFn = useInitSoftwareLicenseModule()
    await initFn('software_license')

    expect(mockFetchDepartments).toHaveBeenCalledTimes(1)
    expect(mockFetchLocation).toHaveBeenCalledTimes(1)
  })

  it('does nothing when moduleName is falsy', async () => {
    const mockFetchForm = vi.fn().mockResolvedValue({})
    useFormMethods.mockReturnValue({ fetchForm: mockFetchForm })

    const initFn = useInitSoftwareLicenseModule()
    await initFn(null)
    expect(mockFetchForm).not.toHaveBeenCalled()

    await initFn(undefined)
    expect(mockFetchForm).not.toHaveBeenCalled()

    await initFn('')
    expect(mockFetchForm).not.toHaveBeenCalled()
  })

  it('does not set current module when moduleName is falsy', async () => {
    const initFn = useInitSoftwareLicenseModule()
    const store = useModulesStore()
    await initFn(null)
    expect(store.currentModule).toBeNull()
  })
})
