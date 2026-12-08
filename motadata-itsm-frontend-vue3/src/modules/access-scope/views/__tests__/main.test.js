import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { routerReplace } = vi.hoisted(() => ({ routerReplace: vi.fn() }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/admin/access-scope' }),
  useRouter: () => ({ replace: routerReplace }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

const allowedModules = ref([])
const availableModules = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      stubs: { RouterView: { name: 'RouterView', template: '<div class="router-view" />' } },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    allowedModules.value = ['admin.user.access_scope', 'admin.users']
    availableModules.value = ['request']
  })

  it('renders the FlotoModule wrapper', () => {
    expect(mountMain().find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders RouterView when permission and license are present', () => {
    const wrapper = mountMain()
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('redirects to 404 when admin.user.access_scope is not in allowedModules', () => {
    allowedModules.value = ['admin.users']
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when license has no intersection with allowed product modules', () => {
    availableModules.value = ['something_unrelated']
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('grants access when license includes any of REQUEST/CHANGE/PROBLEM/RELEASE/ASSET/CMDB', () => {
    availableModules.value = ['cmdb']
    const wrapper = mountMain()
    expect(routerReplace).not.toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('redirects to 404 when admin.users permission is missing', () => {
    allowedModules.value = ['admin.user.access_scope']
    const wrapper = mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    // hasPermission stays false → RouterView not rendered
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(false)
  })

  it('grants permission when both gates pass and license intersects', () => {
    allowedModules.value = ['admin.user.access_scope', 'admin.users']
    availableModules.value = ['change']
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })
})
