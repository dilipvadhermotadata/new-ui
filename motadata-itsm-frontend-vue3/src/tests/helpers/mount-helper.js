import { mount as baseMount, shallowMount as baseShallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

/**
 * Mount a component with Pinia + Router pre-configured.
 * Use instead of bare mount() for components that depend on stores or routing.
 */
export function mountWithPlugins(component, options = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)

  const router = createRouter({
    history: createMemoryHistory(),
    routes: options.routes || [{ path: '/', component: { template: '<div />' } }],
  })

  return baseMount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [
        pinia,
        router,
        ...(options.global?.plugins || []),
      ],
    },
  })
}

/**
 * Shallow mount a component with Pinia + Router pre-configured.
 * Automatically stubs child components for isolated testing.
 */
export function shallowMountWithPlugins(component, options = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)

  const router = createRouter({
    history: createMemoryHistory(),
    routes: options.routes || [{ path: '/', component: { template: '<div />' } }],
  })

  return baseShallowMount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [
        pinia,
        router,
        ...(options.global?.plugins || []),
      ],
    },
  })
}
