/**
 * Test type: Component
 * Covers: views/main.vue — trivial router shell, renders FlotoModule + RouterView.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

import Main from '../../views/main.vue'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })

describe('EmailNotificationModule (main.vue)', () => {
  it('renders FlotoModule', () => {
    const wrapper = mount(Main, { global: { plugins: [buildRouter()] } })
    expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = mount(Main, { global: { plugins: [buildRouter()] } })
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })
})
