import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/admin/print-template' }),
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      stubs: {
        RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
      },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountMain().exists()).toBe(true)
  })

  it('renders the FlotoModule stub', () => {
    expect(mountMain().find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    expect(mountMain().findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })
})
