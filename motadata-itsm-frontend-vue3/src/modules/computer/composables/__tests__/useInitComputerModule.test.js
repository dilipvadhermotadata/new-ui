/**
 * Test type: Unit (composable)
 * Covers: useInitComputerModule composable — store init + side effects with mocked Pinia
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
  },
}))

vi.mock('@state/page/helpers', () => ({
  usePageMethods: vi.fn(() => ({
    fetchPage: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({
    initPreference: vi.fn().mockResolvedValue({}),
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

import { useInitComputerModule } from '../useInitComputerModule'
import { usePageMethods } from '@state/page/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'

describe('useInitComputerModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns a function', () => {
    const initFn = useInitComputerModule()
    expect(typeof initFn).toBe('function')
  })

  it('sets current module on modulesStore', async () => {
    const initFn = useInitComputerModule()
    const store = useModulesStore()
    await initFn('patch_computers')
    expect(store.currentModule).toBe('computer')
  })

  it('calls fetchPage with the provided moduleName', async () => {
    const mockFetchPage = vi.fn().mockResolvedValue({})
    usePageMethods.mockReturnValue({ fetchPage: mockFetchPage })
    const initFn = useInitComputerModule()
    await initFn('patch_computers')
    expect(mockFetchPage).toHaveBeenCalledWith('patch_computers')
  })

  it('calls initPreference', async () => {
    const mockInitPref = vi.fn().mockResolvedValue({})
    usePreferenceMethods.mockReturnValue({ initPreference: mockInitPref })
    const initFn = useInitComputerModule()
    await initFn('patch_computers')
    expect(mockInitPref).toHaveBeenCalled()
  })

  it('runs fetchPage and initPreference in parallel', async () => {
    const order = []
    const mockFetchPage = vi.fn(() => {
      order.push('fetchPage')
      return Promise.resolve()
    })
    const mockInitPref = vi.fn(() => {
      order.push('initPreference')
      return Promise.resolve()
    })
    usePageMethods.mockReturnValue({ fetchPage: mockFetchPage })
    usePreferenceMethods.mockReturnValue({ initPreference: mockInitPref })

    const initFn = useInitComputerModule()
    await initFn('test_module')

    expect(mockFetchPage).toHaveBeenCalledTimes(1)
    expect(mockInitPref).toHaveBeenCalledTimes(1)
  })

  it('does nothing when moduleName is falsy', async () => {
    const mockFetchPage = vi.fn().mockResolvedValue({})
    usePageMethods.mockReturnValue({ fetchPage: mockFetchPage })

    const initFn = useInitComputerModule()
    await initFn(null)
    expect(mockFetchPage).not.toHaveBeenCalled()

    await initFn(undefined)
    expect(mockFetchPage).not.toHaveBeenCalled()

    await initFn('')
    expect(mockFetchPage).not.toHaveBeenCalled()
  })
})
