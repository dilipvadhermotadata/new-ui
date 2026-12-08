import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({})),
  useRoute: vi.fn(() => ({ fullPath: '/admin/templates', query: {}, params: {} })),
  RouterView: { name: 'RouterView', template: '<div />' },
}))

import Main from '../main.vue'

describe('views/main.vue', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(Main, {
      global: {
        mocks: { $route: { fullPath: '/admin/templates' } },
        stubs: {
          RouterView: true,
          FlotoModule: { name: 'FlotoModule', template: '<div><slot /></div>' },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = shallowMount(Main, {
      global: {
        mocks: { $route: { fullPath: '/admin/templates' } },
        stubs: {
          RouterView: true,
          FlotoModule: { name: 'FlotoModule', template: '<div><slot /></div>' },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })
})
