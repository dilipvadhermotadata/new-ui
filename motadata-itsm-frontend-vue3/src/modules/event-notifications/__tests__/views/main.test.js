/**
 * Test type: Component
 * Covers: views/main.vue — permission gate before first render. Tests the three
 * branches: SERVICE_CATALOG → admin.service_catalog, default → admin.automation,
 * else allowed.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const myAllowedModulesRef = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))

import Main from '../../views/main.vue'

const buildRouter = (params = {}) =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/:moduleName?',
        name: 'home',
        component: Main,
        children: [
          { path: '', name: 'inner', component: { template: '<div />' } },
        ],
      },
      { name: '404', path: '/404', component: { template: '<div />' } },
    ],
  })

const mountMain = async ({ params = {}, allowedModules = [] } = {}) => {
  myAllowedModulesRef.value = allowedModules
  const router = buildRouter()
  await router.push({ name: 'home', params })
  await router.isReady()
  const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()

  const wrapper = mount(Main, { global: { plugins: [router] } })
  await wrapper.vm.$nextTick()
  return { wrapper, router, replaceSpy }
}

describe('EventNotificationsModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModulesRef.value = []
  })

  describe('SERVICE_CATALOG sub-route', () => {
    it('redirects to 404 when moduleName=service_catalog and admin.service_catalog is missing', async () => {
      const { replaceSpy } = await mountMain({
        params: { moduleName: 'service_catalog' },
        allowedModules: [],
      })
      expect(replaceSpy).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows when moduleName=service_catalog and admin.service_catalog is granted', async () => {
      const { wrapper, replaceSpy } = await mountMain({
        params: { moduleName: 'service_catalog' },
        allowedModules: ['admin.service_catalog'],
      })
      expect(replaceSpy).not.toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
    })
  })

  describe('default sub-route', () => {
    it('redirects to 404 when admin.automation is missing', async () => {
      const { replaceSpy } = await mountMain({ allowedModules: [] })
      expect(replaceSpy).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows when admin.automation is granted', async () => {
      const { wrapper, replaceSpy } = await mountMain({
        allowedModules: ['admin.automation'],
      })
      expect(replaceSpy).not.toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
    })

    it('renders FlotoModule wrapper', async () => {
      const { wrapper } = await mountMain({
        allowedModules: ['admin.automation'],
      })
      expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
    })
  })

  describe('hasPermission rendering', () => {
    it('hides RouterView until permission gate passes', async () => {
      const { wrapper } = await mountMain({ allowedModules: [] })
      expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(false)
    })
  })
})
