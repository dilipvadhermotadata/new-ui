import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { routerPush, routerReplace, myAllowedModules, availableModules, constants } = vi.hoisted(
  () => ({
    routerPush: vi.fn(),
    routerReplace: vi.fn(),
    myAllowedModules: { value: ['os_deployment.view'] },
    availableModules: { value: ['os_deployment'] },
    constants: { OS_DEPLOYMENT: 'os_deployment' },
  })
)

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: routerReplace }),
  useRoute: () => ({ fullPath: '/os-deployment' }),
  RouterView: { name: 'RouterView', template: '<div class="stub-RouterView" />' },
}))

vi.mock('@composables/useConstants', () => ({
  useConstants: () => constants,
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

const FlotoModuleStub = {
  name: 'FlotoModule',
  template: '<div class="stub-FlotoModule"><slot /></div>',
}

import Main from '../main.vue'

describe('views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModules.value = ['os_deployment.view']
    availableModules.value = ['os_deployment']
  })

  it('mounts and renders FlotoModule wrapper when permission and license OK', () => {
    const w = mount(Main, {
      global: { stubs: { FlotoModule: FlotoModuleStub, RouterView: true } },
    })
    expect(w.exists()).toBe(true)
    expect(routerReplace).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.hasPermission).toBe(true)
  })

  it('shows RouterView when permission allowed', () => {
    const w = mount(Main, {
      global: { stubs: { FlotoModule: FlotoModuleStub } },
    })
    expect(w.find('.stub-RouterView').exists()).toBe(true)
  })

  it('redirects to 404 when user lacks os_deployment.view permission', () => {
    myAllowedModules.value = ['some.other.permission']
    mount(Main, {
      global: { stubs: { FlotoModule: FlotoModuleStub, RouterView: true } },
    })
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to upgrade-plan when license missing OS_DEPLOYMENT', () => {
    availableModules.value = []
    mount(Main, {
      global: { stubs: { FlotoModule: FlotoModuleStub, RouterView: true } },
    })
    expect(routerReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('hasPermission stays false when redirected', () => {
    myAllowedModules.value = []
    const w = mount(Main, {
      global: { stubs: { FlotoModule: FlotoModuleStub, RouterView: true } },
    })
    expect(w.vm.$.setupState.hasPermission).toBe(false)
  })
})
