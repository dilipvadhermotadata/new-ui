import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { setCurrentModule } = vi.hoisted(() => ({ setCurrentModule: vi.fn() }))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/admin/auto-ticket-create' }),
  RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
}))

import MainView from '../main.vue'

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    setCurrentModule.mockClear()
  })

  // main.vue uses Options-API style $route.fullPath → mock it via globalProperties
  const mountMain = (extra = {}) =>
    shallowMount(MainView, {
      global: {
        mocks: { $route: { fullPath: '/admin/auto-ticket-create' } },
        ...(extra.global || {}),
      },
    })

  it('renders FlotoModule wrapper', () => {
    expect(mountMain().find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders a RouterView inside FlotoModule', () => {
    const wrapper = mountMain({
      global: {
        mocks: { $route: { fullPath: '/admin/auto-ticket-create' } },
        stubs: {
          RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('registers the auto-ticket-create module on mount', () => {
    mountMain()
    expect(setCurrentModule).toHaveBeenCalledWith('auto-ticket-create')
  })
})
