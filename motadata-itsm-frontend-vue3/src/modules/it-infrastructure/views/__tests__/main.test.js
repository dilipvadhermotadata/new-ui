import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {}, name: 'test', fullPath: '/test' }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn(() => ({ name: 'admin.it-infrastructure' })),
  }),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MainView from '../main.vue'

describe('MainView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MainView, {
      global: {
        stubs: { FlotoModule: true, RouterView: true },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = shallowMount(MainView, {
      global: {
        stubs: { FlotoModule: true, RouterView: true },
      },
    })
    expect(wrapper.html()).toContain('floto-module-stub')
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = shallowMount(MainView, {
      global: {
        stubs: { FlotoModule: true, RouterView: true },
      },
    })
    expect(wrapper.html()).toContain('router-view-stub')
  })
})
