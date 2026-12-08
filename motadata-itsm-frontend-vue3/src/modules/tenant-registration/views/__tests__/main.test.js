import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Main from '../main.vue'

describe('tenant-registration views/main.vue', () => {
  const mountMain = () =>
    mount(Main, {
      global: {
        mocks: {
          $route: { fullPath: '/register' },
        },
        stubs: {
          RouterView: { template: '<div class="router-view-stub">child</div>' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountMain()
    expect(wrapper.exists()).toBe(true)
  })

  it('wraps content in tenant-registration-module class', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.tenant-registration-module').exists()).toBe(true)
  })

  it('renders a RouterView slot', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.router-view-stub').exists()).toBe(true)
  })
})
