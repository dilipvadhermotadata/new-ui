/**
 * Test type: Integration
 * Covers: views/main.vue + composables/useInitSoftwareLicenseModule.js wired together.
 *
 * Real units: main.vue + useInitSoftwareLicenseModule (real)
 * Boundary mocked: form/preference/status/modules stores + page store (composable's outer deps)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    SOFTWARE_LICENSE: 'software_license',
    ASSET: 'asset',
  },
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ fullPath: '/software-license' })),
  useRouter: vi.fn(() => ({ replace: vi.fn() })),
  onBeforeRouteLeave: vi.fn((cb) => cb({}, {}, vi.fn())),
  RouterView: { template: '<div class="router-view-stub"></div>' },
}))

const initPreferenceSpy = vi.fn().mockResolvedValue({})
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({
    initPreference: initPreferenceSpy,
  })),
}))

const fetchFormSpy = vi.fn().mockResolvedValue({})
vi.mock('@state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({
    fetchForm: fetchFormSpy,
  })),
}))

const fetchStatusSpy = vi.fn().mockResolvedValue({})
vi.mock('@state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({
    fetch: fetchStatusSpy,
  })),
}))

const setCurrentModuleSpy = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: setCurrentModuleSpy,
  })),
}))

const destroyPageSpy = vi.fn()
vi.mock('@state/page', () => ({
  usePageStore: vi.fn(() => ({
    destroy: destroyPageSpy,
  })),
}))

import MainView from '../main.vue'

describe('SoftwareLicenseModule (main.vue) — integration with useInitSoftwareLicenseModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  function createWrapper() {
    return shallowMount(MainView)
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('FlotoModule')
  })

  it('drives the real init composable on mount', async () => {
    createWrapper()
    vi.useRealTimers()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))

    expect(setCurrentModuleSpy).toHaveBeenCalledWith('software-license')
    expect(fetchFormSpy).toHaveBeenCalledWith('software_license')
    expect(fetchStatusSpy).toHaveBeenCalledWith('asset')
    expect(initPreferenceSpy).toHaveBeenCalled()
  })

  it('destroys the page store after route leave (debounced 400ms)', () => {
    createWrapper()
    // onBeforeRouteLeave is invoked synchronously in the mock — destroy is in a setTimeout
    vi.advanceTimersByTime(400)
    expect(destroyPageSpy).toHaveBeenCalledWith('software_license')
  })
})
