import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const fetchTechniciansMock = vi.fn().mockResolvedValue([])
const fetchTechnicianGroupsMock = vi.fn().mockResolvedValue([])
const fetchStatusMock = vi.fn().mockResolvedValue([])
const fetchPrioritiesMock = vi.fn().mockResolvedValue([])

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: vi.fn(() => ({ fetchTechnicians: fetchTechniciansMock })),
}))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: vi.fn(() => ({ fetchTechnicianGroups: fetchTechnicianGroupsMock })),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({ fetch: fetchStatusMock })),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: vi.fn(() => ({ fetchPriorities: fetchPrioritiesMock })),
}))

import { useInitDashboard } from '../useInitDashboard'

describe('useInitDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns a function', () => {
    const initDashboard = useInitDashboard()
    expect(typeof initDashboard).toBe('function')
  })

  it('calls all initialization methods', async () => {
    const initDashboard = useInitDashboard()
    await initDashboard()
    expect(fetchTechniciansMock).toHaveBeenCalledTimes(1)
    expect(fetchTechnicianGroupsMock).toHaveBeenCalledTimes(1)
    expect(fetchPrioritiesMock).toHaveBeenCalledTimes(1)
  })

  it('fetches status for REQUEST and TASK constants', async () => {
    const initDashboard = useInitDashboard()
    await initDashboard()
    expect(fetchStatusMock).toHaveBeenCalledTimes(2)
  })

  it('resolves when all methods complete', async () => {
    const initDashboard = useInitDashboard()
    await expect(initDashboard()).resolves.not.toThrow()
  })
})
