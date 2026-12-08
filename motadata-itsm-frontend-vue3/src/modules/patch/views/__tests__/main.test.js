import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()

let leaveCb = null
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: {}, meta: {}, fullPath: '/patch' })),
  useRouter: vi.fn(() => ({ push: mockRouterPush, replace: mockRouterReplace })),
  onBeforeRouteLeave: vi.fn((cb) => {
    leaveCb = cb
  }),
}))

const mockInitPatchModule = vi.fn()
vi.mock('../../composables/useInitPatchModule', () => ({
  useInitPatchModule: vi.fn(() => mockInitPatchModule),
}))

vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

const patchPageResetSpy = vi.fn()
vi.mock('@state/page/helpers', () => ({
  usePageMethods: vi.fn(() => ({ patchPageReset: patchPageResetSpy })),
}))

const mockAvailableModules = { value: ['patch'] }
const mockMyAllowedModules = { value: ['patch'] }
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: mockAvailableModules })),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ myAllowedModules: mockMyAllowedModules })),
  usePreferenceMethods: vi.fn(() => ({})),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn() })),
}))

import MainView from '../main.vue'

describe('PatchModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockAvailableModules.value = ['patch']
    mockMyAllowedModules.value = ['patch']
    leaveCb = null
  })

  const mountComponent = () => {
    return shallowMount(MainView, {
      global: { stubs: { RouterView: { template: '<div />' } } },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initPatchModule on mount when module is available', async () => {
    mountComponent()
    await vi.dynamicImportSettled()
    expect(mockInitPatchModule).toHaveBeenCalledWith('patch')
  })

  it('redirects to upgrade-plan when patch not in availableModules', async () => {
    mockAvailableModules.value = []
    mountComponent()
    await vi.dynamicImportSettled()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when patch not in myAllowedModules', async () => {
    mockMyAllowedModules.value = []
    mountComponent()
    await vi.dynamicImportSettled()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  // patchPageReset lives on usePageMethods, never on the raw store, so the previous
  // `if (pageStore.patchPageReset)` guard made this cleanup a permanent no-op.
  describe('module leave cleanup', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('resets the patch page state 400ms after leaving the module', () => {
      mountComponent()
      const next = vi.fn()

      leaveCb({}, {}, next)

      expect(next).toHaveBeenCalled()
      expect(patchPageResetSpy).not.toHaveBeenCalled()
      vi.advanceTimersByTime(400)
      expect(patchPageResetSpy).toHaveBeenCalledTimes(1)
    })
  })
})
