import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/admin/project-management/risk-type' }),
}))

import Main from '../views/main.vue'

const mountMain = () =>
  mount(Main, {
    global: {
      mocks: {
        $route: { fullPath: '/admin/project-management/risk-type' },
      },
      stubs: {
        FlotoModule: { name: 'FlotoModule', template: '<div class="floto-module-stub"><slot /></div>' },
        RouterView: { name: 'RouterView', template: '<div class="router-view-stub" />' },
      },
    },
  })

describe('project-management views/main.vue', () => {
  it('renders without errors', () => {
    const wrapper = mountMain()
    expect(wrapper.exists()).toBe(true)
  })

  it('wraps content in a FlotoModule', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.floto-module-stub').exists()).toBe(true)
  })

  it('renders the RouterView inside the FlotoModule', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.router-view-stub').exists()).toBe(true)
  })
})
