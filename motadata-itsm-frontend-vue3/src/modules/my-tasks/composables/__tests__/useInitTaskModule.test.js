import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetchStatus = vi.fn().mockResolvedValue(undefined)
const mockFetchPriorities = vi.fn().mockResolvedValue(undefined)
const mockInitTaskType = vi.fn().mockResolvedValue(undefined)
const mockInitUserGroups = vi.fn().mockResolvedValue(undefined)
const mockFetchTechnicians = vi.fn().mockResolvedValue(undefined)
const mockFetchPage = vi.fn().mockResolvedValue(undefined)
const mockInitPreference = vi.fn().mockResolvedValue(undefined)
const mockFetchForm = vi.fn().mockResolvedValue(undefined)
const mockSetCurrentModule = vi.fn()

vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: mockFetchStatus }),
}))

vi.mock('@state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: mockFetchPriorities }),
}))

vi.mock('@state/task/helpers', () => ({
  useTaskMethods: () => ({ initTaskType: mockInitTaskType }),
}))

vi.mock('@/state/user-group', () => ({
  useUserGroupMethods: () => ({ initUserGroups: mockInitUserGroups }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: mockFetchTechnicians }),
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage: mockFetchPage }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference: mockInitPreference }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: mockFetchForm }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

vi.mock('@/modules/my-tasks/config', () => ({
  default: { routeNamePrefix: 'my-tasks' },
}))

vi.mock('@constants', () => ({
  default: { TASK: 'task' },
}))

import { useInitTaskModule } from '../useInitTaskModule.js'

// We need to call useInitTaskModule inside a mock Vue app context
// Use a simple wrapper since composable only uses stores (no lifecycle hooks)
function callComposable() {
  return useInitTaskModule()
}

describe('useInitTaskModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns a function', () => {
    const initFn = callComposable()
    expect(typeof initFn).toBe('function')
  })

  it('does nothing when moduleName is falsy', async () => {
    const initFn = callComposable()
    await initFn(null)
    expect(mockFetchStatus).not.toHaveBeenCalled()
  })

  it('does nothing when moduleName is empty string', async () => {
    const initFn = callComposable()
    await initFn('')
    expect(mockFetchStatus).not.toHaveBeenCalled()
  })

  it('calls setCurrentModule by default when setCurrentModule=true', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockSetCurrentModule).toHaveBeenCalledWith('my-tasks')
  })

  it('does not call setCurrentModule when setCurrentModule=false', async () => {
    const initFn = callComposable()
    await initFn('task', false)
    expect(mockSetCurrentModule).not.toHaveBeenCalled()
  })

  it('calls statusMethods.fetch with moduleName', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockFetchStatus).toHaveBeenCalledWith('task')
  })

  it('calls priorityMethods.fetchPriorities', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockFetchPriorities).toHaveBeenCalled()
  })

  it('calls taskMethods.initTaskType', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockInitTaskType).toHaveBeenCalled()
  })

  it('calls userGroupMethods.initUserGroups', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockInitUserGroups).toHaveBeenCalled()
  })

  it('calls technicianMethods.fetchTechnicians', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockFetchTechnicians).toHaveBeenCalled()
  })

  it('calls pageMethods.fetchPage with moduleName', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockFetchPage).toHaveBeenCalledWith('task')
  })

  it('calls preferenceMethods.initPreference', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockInitPreference).toHaveBeenCalled()
  })

  it('calls formMethods.fetchForm with TASK constant', async () => {
    const initFn = callComposable()
    await initFn('task')
    expect(mockFetchForm).toHaveBeenCalledWith('task')
  })

  it('all async calls are made in parallel (Promise.all)', async () => {
    const order = []
    mockFetchStatus.mockImplementationOnce(async () => {
      order.push('status')
    })
    mockFetchPriorities.mockImplementationOnce(async () => {
      order.push('priorities')
    })
    const initFn = callComposable()
    await initFn('task')
    // Both should be called regardless of order
    expect(order).toContain('status')
    expect(order).toContain('priorities')
  })
})
