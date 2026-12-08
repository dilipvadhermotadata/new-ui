import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockSetCurrentModule = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ query: {}, params: {}, meta: {}, name: 'auth', path: '/auth' }),
  RouterView: { template: '<div />' },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: mockSetCurrentModule,
    getModuleRoute: vi.fn().mockReturnValue('/dashboard'),
    currentModule: 'auth',
  }),
}))

import MainView from '../main.vue'

describe('Auth Main View (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with FlotoModule wrapper', () => {
    const wrapper = shallowMount(MainView, {
      global: {
        stubs: {
          FlotoModule: { template: '<div class="floto-module"><slot /></div>' },
          'router-view': { template: '<div class="router-view-stub" />' },
        },
      },
    })
    expect(wrapper.find('.floto-module').exists()).toBe(true)
    expect(wrapper.find('.auth-container').exists()).toBe(true)
  })

  it('calls setCurrentModule("auth") on mount', () => {
    shallowMount(MainView, {
      global: {
        stubs: {
          FlotoModule: { template: '<div><slot /></div>' },
          'router-view': { template: '<div />' },
        },
      },
    })
    expect(mockSetCurrentModule).toHaveBeenCalledWith('auth')
    expect(mockSetCurrentModule).toHaveBeenCalledTimes(1)
  })
})
