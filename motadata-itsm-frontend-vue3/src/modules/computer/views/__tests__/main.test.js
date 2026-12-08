/**
 * Test type: Integration
 * Covers: views/main.vue + composables/useInitComputerModule.js wired together.
 *
 * Real units: main.vue + useInitComputerModule (real)
 * Boundary mocked: page/preference/modules stores (the composable's outer deps)
 * Contract verified: when main mounts with a valid license/allowed module, it
 *   resolves the route's configType and drives the real composable, which in
 *   turn calls fetchPage + initPreference + setCurrentModule with the right args.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    PATCH: 'patch',
    DEPLOYMENT: 'deployment',
    VULN: 'vuln',
    PATCH_COMPUTERS: 'patch_computers',
    VULN_ENDPOINT_SCOPE: 'endpoint_scope',
  },
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    fullPath: '/computer/packages_computers',
    params: { configType: 'packages_computers' },
  })),
  useRouter: vi.fn(() => ({
    replace: vi.fn(),
  })),
  onBeforeRouteLeave: vi.fn((cb) => cb({}, {}, vi.fn())),
  RouterView: { template: '<div class="router-view-stub"></div>' },
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['patch', 'deployment'] },
  })),
}))

// preference/helpers is consumed by BOTH main.vue (myAllowedModules)
// and the real useInitComputerModule (initPreference). Provide both.
const initPreferenceSpy = vi.fn().mockResolvedValue({})
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['patch', 'deployment'] },
  })),
  usePreferenceMethods: vi.fn(() => ({
    initPreference: initPreferenceSpy,
  })),
}))

// page/helpers is consumed by the real composable.
const fetchPageSpy = vi.fn().mockResolvedValue({})
vi.mock('@state/page/helpers', () => ({
  usePageMethods: vi.fn(() => ({
    fetchPage: fetchPageSpy,
  })),
}))

// modulesStore is consumed by the real composable.
const setCurrentModuleSpy = vi.fn()
vi.mock('@/state/modulesStore', () => {
  const useModulesStore = vi.fn(() => ({
    setCurrentModule: setCurrentModuleSpy,
  }))
  return { useModulesStore }
})

// Module config — keep real if possible. If config has heavy deps, mock minimally.
vi.mock('@/modules/computer/config', () => ({
  default: { routeNamePrefix: 'computer' },
}))

// IMPORTANT: useInitComputerModule is NOT mocked — that's the integration boundary.

import MainView from '../main.vue'
import { useRouter } from 'vue-router'

describe('ComputerModule (main.vue) — integration with useInitComputerModule', () => {
  let mockRouter

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockRouter = { replace: vi.fn() }
    useRouter.mockReturnValue(mockRouter)
  })

  function createWrapper() {
    return shallowMount(MainView)
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('stub-FlotoModule')
  })

  it('drives the real init composable on mount with the route configType', async () => {
    createWrapper()
    // wait for onMounted async chain
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))

    // Real composable was called → it set the current module from config
    expect(setCurrentModuleSpy).toHaveBeenCalledWith('computer')
    // Real composable forwarded the route configType to fetchPage
    expect(fetchPageSpy).toHaveBeenCalledWith('packages_computers')
    // Real composable also kicked off preference init
    expect(initPreferenceSpy).toHaveBeenCalled()
  })

  it('falls back to PATCH_COMPUTERS when route configType is missing', async () => {
    const { useRoute } = await import('vue-router')
    useRoute.mockReturnValueOnce({
      fullPath: '/computer',
      params: {},
    })
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(fetchPageSpy).toHaveBeenCalledWith('patch_computers')
  })

  it('redirects to upgrade-plan when no patch, deployment, or vuln modules and skips init', async () => {
    const { useLicenseComputed } = await import('@state/license/helpers')
    useLicenseComputed.mockReturnValueOnce({
      availableModules: { value: [] },
    })
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    expect(fetchPageSpy).not.toHaveBeenCalled()
  })

  it('redirects to 404 when modules not in allowed list and skips init', async () => {
    const { usePreferenceComputed } = await import('@state/preference/helpers')
    usePreferenceComputed.mockReturnValueOnce({
      myAllowedModules: { value: [] },
    })
    createWrapper()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    expect(fetchPageSpy).not.toHaveBeenCalled()
  })

  // Bug 41xxx: a Vulnerability-standalone user reaching /computer/endpoint_scope
  // must pass BOTH guards (VULN now counts as a valid licensed/allowed module)
  // and load the endpoint scope, instead of being bounced to upgrade-plan / 404.
  describe('Vulnerability standalone license access', () => {
    async function setVulnOnlyRoute() {
      const { useRoute } = await import('vue-router')
      useRoute.mockReturnValueOnce({
        fullPath: '/computer/endpoint_scope',
        params: { configType: 'endpoint_scope' },
      })
    }

    it('does NOT redirect to upgrade-plan when only VULN is licensed', async () => {
      const { useLicenseComputed } = await import('@state/license/helpers')
      const { usePreferenceComputed } = await import('@state/preference/helpers')
      useLicenseComputed.mockReturnValueOnce({
        availableModules: { value: ['vuln'] },
      })
      usePreferenceComputed.mockReturnValueOnce({
        myAllowedModules: { value: ['vuln'] },
      })
      await setVulnOnlyRoute()
      createWrapper()
      await new Promise((r) => setTimeout(r, 0))
      await new Promise((r) => setTimeout(r, 0))
      expect(mockRouter.replace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })

    it('does NOT redirect to 404 when user is allowed only VULN', async () => {
      const { useLicenseComputed } = await import('@state/license/helpers')
      const { usePreferenceComputed } = await import('@state/preference/helpers')
      useLicenseComputed.mockReturnValueOnce({
        availableModules: { value: ['vuln'] },
      })
      usePreferenceComputed.mockReturnValueOnce({
        myAllowedModules: { value: ['vuln'] },
      })
      await setVulnOnlyRoute()
      createWrapper()
      await new Promise((r) => setTimeout(r, 0))
      await new Promise((r) => setTimeout(r, 0))
      expect(mockRouter.replace).not.toHaveBeenCalledWith({ name: '404' })
    })

    it('drives init with the endpoint_scope configType for a VULN-only user', async () => {
      const { useLicenseComputed } = await import('@state/license/helpers')
      const { usePreferenceComputed } = await import('@state/preference/helpers')
      useLicenseComputed.mockReturnValueOnce({
        availableModules: { value: ['vuln'] },
      })
      usePreferenceComputed.mockReturnValueOnce({
        myAllowedModules: { value: ['vuln'] },
      })
      await setVulnOnlyRoute()
      createWrapper()
      await new Promise((r) => setTimeout(r, 0))
      await new Promise((r) => setTimeout(r, 0))
      expect(mockRouter.replace).not.toHaveBeenCalled()
      expect(fetchPageSpy).toHaveBeenCalledWith('endpoint_scope')
      expect(setCurrentModuleSpy).toHaveBeenCalledWith('computer')
    })

    it('still redirects to 404 when VULN is licensed but the user is not allowed it', async () => {
      const { useLicenseComputed } = await import('@state/license/helpers')
      const { usePreferenceComputed } = await import('@state/preference/helpers')
      useLicenseComputed.mockReturnValueOnce({
        availableModules: { value: ['vuln'] },
      })
      usePreferenceComputed.mockReturnValueOnce({
        myAllowedModules: { value: [] },
      })
      await setVulnOnlyRoute()
      createWrapper()
      await new Promise((r) => setTimeout(r, 0))
      await new Promise((r) => setTimeout(r, 0))
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
      expect(fetchPageSpy).not.toHaveBeenCalled()
    })
  })
})
