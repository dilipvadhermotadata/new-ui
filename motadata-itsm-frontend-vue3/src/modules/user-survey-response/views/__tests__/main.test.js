import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const mockRoute = ref({ fullPath: '/user-survey-response?uarToken=abc' })

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute.value,
}))

// vue-router's plugin registers `<RouterView />` globally in production. Tests
// don't install the plugin, so register a stub on global.stubs.
const RouterViewStub = { name: 'RouterView', template: '<div class="stub-RouterView" />' }

import MainView from '../main.vue'

const mountMain = () =>
  mount(MainView, { global: { stubs: { RouterView: RouterViewStub } } })

describe('user-survey-response/main.vue', () => {
  it('renders the wrapper div', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.user-survey-response-module').exists()).toBe(true)
  })

  it('renders a RouterView inside the wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('uses the route fullPath as :key so navigation rebinds the view', () => {
    const wrapper = mountMain()
    const rv = wrapper.findComponent({ name: 'RouterView' })
    expect(rv.exists()).toBe(true)
    // Vue exposes the v-bind:key via the rendered vnode key
    expect(rv.vm.$.vnode.key).toBe(mockRoute.value.fullPath)
  })
})
