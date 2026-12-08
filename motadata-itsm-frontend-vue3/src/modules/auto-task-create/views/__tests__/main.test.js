import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { setCurrentModule } = vi.hoisted(() => ({ setCurrentModule: vi.fn() }))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/admin/auto-task-create' }),
  RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
}))

import MainView from '../main.vue'

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    setCurrentModule.mockClear()
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = shallowMount(MainView)
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders a RouterView inside FlotoModule', () => {
    const wrapper = shallowMount(MainView, {
      global: {
        stubs: {
          RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('registers the auto-task-create module on mount', () => {
    shallowMount(MainView)
    expect(setCurrentModule).toHaveBeenCalledWith('auto-task-create')
  })
})
