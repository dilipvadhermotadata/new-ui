import { describe, it, expect, vi, beforeEach } from 'vitest'

const fetchDepartments = vi.fn().mockResolvedValue()
const fetchLocation = vi.fn().mockResolvedValue()
const initTechnicians = vi.fn().mockResolvedValue()
const initUserGroups = vi.fn().mockResolvedValue()
const initCompany = vi.fn().mockResolvedValue()

vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments }),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationMethods: () => ({ fetchLocation }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians }),
}))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({ initUserGroups }),
}))
vi.mock('@/state/company/helpers', () => ({
  useCompanyMethods: () => ({ initCompany }),
}))
const fetchPage = vi.fn().mockResolvedValue()
vi.mock('@/state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage }),
}))

import { useInitSurveyModule } from '../useInitSurveyModule'

describe('useInitSurveyModule', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns an init function', () => {
    const init = useInitSurveyModule()
    expect(typeof init).toBe('function')
  })

  it('init function calls all 5 fetch helpers in parallel', async () => {
    const init = useInitSurveyModule()
    await init()
    expect(fetchDepartments).toHaveBeenCalled()
    expect(fetchLocation).toHaveBeenCalled()
    expect(initTechnicians).toHaveBeenCalled()
    expect(initUserGroups).toHaveBeenCalled()
    expect(initCompany).toHaveBeenCalled()
  })

  // Saved searches now load from the list; fetching here reset the search bar on back-navigation.
  it('does not fetch page/search state on init', async () => {
    await useInitSurveyModule()()
    expect(fetchPage).not.toHaveBeenCalled()
  })

  it('rejects when any underlying fetch rejects (Promise.all semantics)', async () => {
    fetchDepartments.mockRejectedValueOnce(new Error('boom'))
    const init = useInitSurveyModule()
    await expect(init()).rejects.toThrow('boom')
  })
})
