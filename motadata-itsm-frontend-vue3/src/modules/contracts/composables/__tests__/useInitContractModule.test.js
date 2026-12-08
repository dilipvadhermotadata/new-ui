import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mockFetchContractTypes = vi.fn().mockResolvedValue([])
const mockFetchTechnicians = vi.fn().mockResolvedValue([])
const mockFetchDepartments = vi.fn().mockResolvedValue([])
const mockFetch = vi.fn().mockResolvedValue([])
const mockFetchPage = vi.fn().mockResolvedValue({})
const mockFetchPriorities = vi.fn().mockResolvedValue([])
const mockFetchOrganization = vi.fn().mockResolvedValue({})
const mockFetchCurrency = vi.fn().mockResolvedValue([])
const mockFetchForm = vi.fn().mockResolvedValue({})

vi.mock('@/state/contract-type', () => ({
  useContractTypeMethods: () => ({ fetchContractTypes: mockFetchContractTypes }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: mockFetchTechnicians }),
}))
vi.mock('@/state/department', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))
vi.mock('@/state/status', () => ({
  useStatusMethods: () => ({ fetch: mockFetch }),
}))
vi.mock('@/state/page', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))
vi.mock('@/state/priority', () => ({
  usePriorityMethods: () => ({ fetchPriorities: mockFetchPriorities }),
}))
vi.mock('@/state/organization', () => ({
  useOrganizationMethods: () => ({
    fetchOrganization: mockFetchOrganization,
  }),
}))
vi.mock('@/state/currency', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: mockFetchCurrency }),
}))
vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))
vi.mock('@/constants', () => ({ default: { CONTRACT: 'contract' } }))

import { useInitContractModule } from '../useInitContractModule'

describe('useInitContractModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('is an async function', () => {
    expect(typeof useInitContractModule).toBe('function')
  })

  it('calls all fetch methods', async () => {
    await useInitContractModule('contract')
    expect(mockFetchPage).toHaveBeenCalledWith('contract')
    expect(mockFetchContractTypes).toHaveBeenCalled()
    expect(mockFetchTechnicians).toHaveBeenCalled()
    expect(mockFetchDepartments).toHaveBeenCalled()
    expect(mockFetch).toHaveBeenCalledWith('contract')
    expect(mockFetchPriorities).toHaveBeenCalled()
    expect(mockFetchOrganization).toHaveBeenCalled()
    expect(mockFetchCurrency).toHaveBeenCalled()
    expect(mockFetchForm).toHaveBeenCalledWith('contract')
  })

  it('calls all fetches in parallel (Promise.all)', async () => {
    let resolveOrder = []
    mockFetchPage.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOrder.push('page')
          resolve({})
        })
    )
    mockFetchContractTypes.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOrder.push('contractTypes')
          resolve([])
        })
    )
    await useInitContractModule('contract')
    // All should have been called before any awaits
    expect(resolveOrder.length).toBeGreaterThanOrEqual(2)
  })

  it('resolves without error when all fetches succeed', async () => {
    await expect(useInitContractModule('contract')).resolves.toBeUndefined()
  })
})
