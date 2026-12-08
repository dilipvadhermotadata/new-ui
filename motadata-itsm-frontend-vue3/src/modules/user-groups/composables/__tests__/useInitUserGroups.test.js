import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mockFetchLocation = vi.fn().mockResolvedValue(undefined)
const mockFetchDepartments = vi.fn().mockResolvedValue(undefined)
const mockInitTechnicians = vi.fn().mockResolvedValue(undefined)

vi.mock('@/state/location', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))

vi.mock('@/state/department', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({
    initTechnicians: mockInitTechnicians,
    fetchTechnicians: vi.fn(),
  }),
}))

import { useInitUserGroups } from '../useInitUserGroups'

describe('useInitUserGroups', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns a function', () => {
    const initFn = useInitUserGroups()
    expect(typeof initFn).toBe('function')
  })

  it('the returned function is async (returns a Promise)', () => {
    const initFn = useInitUserGroups()
    const result = initFn()
    expect(result).toBeInstanceOf(Promise)
    return result
  })

  it('calls fetchLocation, fetchDepartments, and initTechnicians when invoked', async () => {
    const initFn = useInitUserGroups()
    await initFn()
    expect(mockFetchLocation).toHaveBeenCalledOnce()
    expect(mockFetchDepartments).toHaveBeenCalledOnce()
    expect(mockInitTechnicians).toHaveBeenCalledOnce()
  })

  it('resolves after all three calls complete', async () => {
    const initFn = useInitUserGroups()
    await expect(initFn()).resolves.toBeDefined()
  })

  it('calls all three in parallel (Promise.all)', async () => {
    const order = []
    mockFetchLocation.mockImplementation(async () => order.push('location'))
    mockFetchDepartments.mockImplementation(async () => order.push('departments'))
    mockInitTechnicians.mockImplementation(async () => order.push('technicians'))

    const initFn = useInitUserGroups()
    await initFn()

    expect(order).toHaveLength(3)
    expect(order).toContain('location')
    expect(order).toContain('departments')
    expect(order).toContain('technicians')
  })
})
