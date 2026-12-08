import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { routerReplace } = vi.hoisted(() => ({ routerReplace: vi.fn() }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/admin/purchase-management' }),
  useRouter: () => ({ replace: routerReplace }),
}))

vi.mock('@constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

const myAllowedModules = ref([])
const availableModules = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      stubs: { RouterView: { name: 'RouterView', template: '<div class="router-view" />' } },
      mocks: { $route: { fullPath: '/admin/purchase-management' } },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    myAllowedModules.value = ['admin.purchase_management']
    availableModules.value = ['purchase']
  })

  it('renders without errors', () => {
    expect(mountMain().exists()).toBe(true)
  })

  it('renders FlotoModule when permission and license are present', () => {
    expect(mountMain().find('.stub-FlotoModule').exists()).toBe(true)
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('renders RouterView when access is granted', () => {
    expect(mountMain().findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('redirects to 404 when admin.purchase_management permission is missing', () => {
    myAllowedModules.value = []
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to upgrade-plan when PURCHASE is not in available license modules', () => {
    availableModules.value = []
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 (permission) even when license is also missing', () => {
    myAllowedModules.value = []
    availableModules.value = []
    mountMain()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })
})
