import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Mock vue-router ──
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {}, fullPath: '/contract' } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'contract', fullPath: '/contract' }),
  onBeforeRouteLeave: vi.fn((cb) => cb({}, {}, vi.fn())),
}))

// ── Mock stores ──
const mockAvailableModules = vi.hoisted(() => ({ value: ['contract'] }))
const mockMyAllowedModules = vi.hoisted(() => ({ value: ['contract'] }))

vi.mock('@state/license', () => ({
  useLicenseStore: () => ({
    availableModules: mockAvailableModules.value,
  }),
}))

vi.mock('@state/preference', () => ({
  usePreferenceStore: () => ({
    myAllowedModules: mockMyAllowedModules.value,
  }),
}))

vi.mock('@state/page', () => ({
  usePageStore: () => ({
    destroy: vi.fn(),
  }),
}))

vi.mock('@constants', () => ({ default: { CONTRACT: 'contract' } }))

vi.mock('../../composables/useInitContractModule', () => ({
  useInitContractModule: vi.fn(),
}))

import MainView from '../../views/main.vue'

describe('views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockAvailableModules.value = ['contract']
    mockMyAllowedModules.value = ['contract']
  })

  const mountComponent = (options = {}) =>
    shallowMount(MainView, {
      global: { plugins: [createPinia()] },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('redirects to upgrade-plan when module not licensed', () => {
    mockAvailableModules.value = []
    mountComponent()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when user lacks permission', () => {
    mockMyAllowedModules.value = []
    mountComponent()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not redirect when licensed and permitted', () => {
    mountComponent()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('calls useInitContractModule on mount', async () => {
    const { useInitContractModule } = await import(
      '../../composables/useInitContractModule'
    )
    mountComponent()
    expect(useInitContractModule).toHaveBeenCalledWith('contract')
  })
})
