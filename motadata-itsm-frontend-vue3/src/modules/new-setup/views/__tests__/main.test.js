import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockSetCurrentModule = vi.fn()

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: mockSetCurrentModule,
    getModuleRoute: vi.fn(),
  })),
}))

vi.mock('@/components/setup-guide/setup-guide-provider.vue', () => ({
  default: {
    name: 'SetupGuideProvider',
    template: '<div><slot /></div>',
  },
}))

import MainView from '../main.vue'

const mountOptions = {
  global: {
    mocks: {
      $route: { fullPath: '/setup' },
    },
    stubs: {
      FlotoModule: { template: '<div class="stub-FlotoModule"><slot /></div>' },
      RouterView: { template: '<div class="router-view-stub" />' },
    },
  },
}

describe('main.vue (NewSetupModule)', () => {
  beforeEach(() => {
    mockSetCurrentModule.mockClear()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MainView, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('contains FlotoModule wrapper', () => {
    const wrapper = shallowMount(MainView, mountOptions)
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('calls setCurrentModule on mount', () => {
    shallowMount(MainView, mountOptions)
    expect(mockSetCurrentModule).toHaveBeenCalledWith('product-setup')
  })
})
