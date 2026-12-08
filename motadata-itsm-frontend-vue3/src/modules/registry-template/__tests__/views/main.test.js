/**
 * Test type: Component
 * Covers: main.vue — onMounted permission gate.
 *   - Missing PATCH+DEPLOYMENT licence → router.replace upgrade-plan
 *   - Missing admin.patch_management module → router.replace 404
 *   - Otherwise → renders FlotoModule + RouterView
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const myAllowedModulesRef = ref([])
const availableModulesRef = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('@constants', () => ({
  default: { PATCH: 'patch', DEPLOYMENT: 'deployment' },
}))

import Main from '../../views/main.vue'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { name: 'upgrade-plan', path: '/upgrade', component: { template: '<div />' } },
      { name: '404', path: '/404', component: { template: '<div />' } },
    ],
  })

describe('RegistryTemplateModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModulesRef.value = []
    availableModulesRef.value = []
  })

  it('redirects to upgrade-plan when neither PATCH nor DEPLOYMENT is licensed', async () => {
    availableModulesRef.value = []
    myAllowedModulesRef.value = ['admin.patch_management']
    const router = buildRouter()
    const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()

    mount(Main, { global: { plugins: [router] } })
    await new Promise((r) => setTimeout(r, 0))

    expect(replaceSpy).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does not redirect to upgrade-plan when only PATCH is licensed', async () => {
    availableModulesRef.value = ['patch']
    myAllowedModulesRef.value = ['admin.patch_management']
    const router = buildRouter()
    const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()

    mount(Main, { global: { plugins: [router] } })
    await new Promise((r) => setTimeout(r, 0))

    expect(replaceSpy).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does not redirect to upgrade-plan when only DEPLOYMENT is licensed', async () => {
    availableModulesRef.value = ['deployment']
    myAllowedModulesRef.value = ['admin.patch_management']
    const router = buildRouter()
    const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()

    mount(Main, { global: { plugins: [router] } })
    await new Promise((r) => setTimeout(r, 0))

    expect(replaceSpy).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when license passes but admin.patch_management is not allowed', async () => {
    availableModulesRef.value = ['patch']
    myAllowedModulesRef.value = []
    const router = buildRouter()
    const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()

    mount(Main, { global: { plugins: [router] } })
    await new Promise((r) => setTimeout(r, 0))

    expect(replaceSpy).toHaveBeenCalledWith({ name: '404' })
  })

  it('hides the RouterView until permission check passes', () => {
    availableModulesRef.value = []
    const router = buildRouter()
    vi.spyOn(router, 'replace').mockResolvedValue()
    const wrapper = mount(Main, { global: { plugins: [router] } })
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(false)
  })

  it('renders FlotoModule + RouterView when license + module gates pass', async () => {
    availableModulesRef.value = ['patch']
    myAllowedModulesRef.value = ['admin.patch_management']
    const router = buildRouter()
    vi.spyOn(router, 'replace').mockResolvedValue()

    const wrapper = mount(Main, { global: { plugins: [router] } })
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })
})
