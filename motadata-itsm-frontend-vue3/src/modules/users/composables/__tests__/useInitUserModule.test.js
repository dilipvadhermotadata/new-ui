import { vi, describe, it, expect, beforeEach } from 'vitest'

const mockSetCurrentModule = vi.fn()
const mockFetchLocation = vi.fn(() => Promise.resolve())
const mockFetchDepartments = vi.fn(() => Promise.resolve())
const mockFetchRequesterGroups = vi.fn(() => Promise.resolve())
const mockFetchTechnicianGroups = vi.fn(() => Promise.resolve())
const mockFetchForm = vi.fn(() => Promise.resolve())
const mockFetchPage = vi.fn(() => Promise.resolve())

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))

vi.mock('@state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: mockFetchDepartments }),
}))

vi.mock('@state/location/helpers', () => ({
  useLocationMethods: () => ({ fetchLocation: mockFetchLocation }),
}))

vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    fetchRequesterGroups: mockFetchRequesterGroups,
    fetchTechnicianGroups: mockFetchTechnicianGroups,
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

vi.mock('../../config.js', () => ({
  default: { name: 'users' },
}))

import { useInitUserModule } from '../useInitUserModule'

describe('useInitUserModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns a function', () => {
    const initUserModule = useInitUserModule()
    expect(typeof initUserModule).toBe('function')
  })

  it('does nothing when userType is undefined', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule(undefined)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
    expect(mockFetchLocation).not.toHaveBeenCalled()
  })

  it('does nothing when userType is null', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule(null)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('sets current module to config.name when called with userType', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('technician')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('users')
  })

  it('does not reload saved searches, which would reset the search bar on every remount', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('technician')
    await initUserModule('technician')
    expect(mockFetchPage).not.toHaveBeenCalled()
  })

  it('calls fetchLocation', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('technician')
    expect(mockFetchLocation).toHaveBeenCalled()
  })

  it('fetches the User form definition that bulk update and the column picker read', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('technician')
    expect(mockFetchForm).toHaveBeenCalledWith('user')
  })

  it('does not fetch the User form when userType is missing', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule(undefined)
    expect(mockFetchForm).not.toHaveBeenCalled()
  })

  it('calls fetchDepartments', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('requester')
    expect(mockFetchDepartments).toHaveBeenCalled()
  })

  it('calls fetchRequesterGroups', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('requester')
    expect(mockFetchRequesterGroups).toHaveBeenCalled()
  })

  it('calls fetchTechnicianGroups', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('technician')
    expect(mockFetchTechnicianGroups).toHaveBeenCalled()
  })

  it('calls all fetch methods in parallel with requester type', async () => {
    const initUserModule = useInitUserModule()
    await initUserModule('requester')
    expect(mockFetchLocation).toHaveBeenCalled()
    expect(mockFetchDepartments).toHaveBeenCalled()
    expect(mockFetchRequesterGroups).toHaveBeenCalled()
    expect(mockFetchTechnicianGroups).toHaveBeenCalled()
  })
})
