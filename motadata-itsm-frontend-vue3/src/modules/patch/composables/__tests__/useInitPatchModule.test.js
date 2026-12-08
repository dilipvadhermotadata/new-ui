import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: vi.fn(),
  })),
}))
vi.mock('@/modules/patch/config', () => ({
  default: { routeNamePrefix: 'patch' },
}))

import { useInitPatchModule } from '../useInitPatchModule'
import { useModulesStore } from '@/state/modulesStore'

describe('useInitPatchModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns a function', () => {
    const initFn = useInitPatchModule()
    expect(typeof initFn).toBe('function')
  })

  it('calls setCurrentModule with config.routeNamePrefix when moduleName is provided', async () => {
    const mockStore = { setCurrentModule: vi.fn() }
    useModulesStore.mockReturnValue(mockStore)

    const initFn = useInitPatchModule()
    await initFn('patch')

    expect(mockStore.setCurrentModule).toHaveBeenCalledWith('patch')
  })

  it('does nothing when moduleName is null', async () => {
    const mockStore = { setCurrentModule: vi.fn() }
    useModulesStore.mockReturnValue(mockStore)

    const initFn = useInitPatchModule()
    await initFn(null)

    expect(mockStore.setCurrentModule).not.toHaveBeenCalled()
  })

  it('does nothing when moduleName is undefined', async () => {
    const mockStore = { setCurrentModule: vi.fn() }
    useModulesStore.mockReturnValue(mockStore)

    const initFn = useInitPatchModule()
    await initFn(undefined)

    expect(mockStore.setCurrentModule).not.toHaveBeenCalled()
  })

  it('does nothing when moduleName is empty string', async () => {
    const mockStore = { setCurrentModule: vi.fn() }
    useModulesStore.mockReturnValue(mockStore)

    const initFn = useInitPatchModule()
    await initFn('')

    expect(mockStore.setCurrentModule).not.toHaveBeenCalled()
  })
})
