import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const initPreference = vi.fn().mockResolvedValue()
const fetchPage = vi.fn().mockResolvedValue()
const fetchStatus = vi.fn().mockResolvedValue()
const fetchTaskStatus = vi.fn().mockResolvedValue()
const fetchPriorities = vi.fn().mockResolvedValue()
const fetchProjectTypes = vi.fn().mockResolvedValue()
const fetchLocation = vi.fn().mockResolvedValue()
const fetchCustomRules = vi.fn().mockResolvedValue()
const fetchTaskType = vi.fn().mockResolvedValue()

vi.mock('@/state/page', () => ({
  usePageMethods: () => ({ fetchPage }),
}))
vi.mock('@state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: fetchStatus, fetchTaskStatus }),
}))
vi.mock('@state/location', () => ({
  useLocationMethods: () => ({ fetchLocation }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference }),
}))
vi.mock('@/state/project-type/helpers', () => ({
  useProjectTypeMethods: () => ({ fetchProjectTypes }),
}))
vi.mock('@/state/task/helpers', () => ({
  useTaskMethods: () => ({ fetchTaskType }),
}))

import { useInitProjectModule } from '../useInitProjectModule'

describe('useInitProjectModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns a function', () => {
    const init = useInitProjectModule()
    expect(typeof init).toBe('function')
  })

  it('calls all 9 initialization methods in parallel', async () => {
    const init = useInitProjectModule()
    await init()

    expect(initPreference).toHaveBeenCalledOnce()
    expect(fetchPage).toHaveBeenCalledWith('project')
    expect(fetchStatus).toHaveBeenCalledWith('project')
    expect(fetchTaskStatus).toHaveBeenCalledOnce()
    expect(fetchPriorities).toHaveBeenCalledOnce()
    expect(fetchProjectTypes).toHaveBeenCalledOnce()
    expect(fetchLocation).toHaveBeenCalledOnce()
    expect(fetchCustomRules).toHaveBeenCalledWith('project')
    expect(fetchTaskType).toHaveBeenCalledOnce()
  })

  it('re-throws errors from any init call', async () => {
    fetchPage.mockRejectedValueOnce(new Error('network error'))
    const init = useInitProjectModule()
    await expect(init()).rejects.toThrow('network error')
  })
})
