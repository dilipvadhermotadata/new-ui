import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const replaceFn = vi.fn()
const setCurrentModule = vi.fn()
const myAllowedModulesRef = ref([])

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: replaceFn }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))

import Main from '../main.vue'

const allPermissions = ['admin', 'admin.organization', 'admin.organization.business_hours']

describe('business-hours main view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModulesRef.value = [...allPermissions]
  })

  const baseMountOpts = {
    global: {
      mocks: { $route: { fullPath: '/business-hours' } },
      stubs: { RouterView: { template: '<div class="rv" />' } },
    },
  }

  it('always sets the current module to "business-hours"', () => {
    mount(Main, baseMountOpts)
    expect(setCurrentModule).toHaveBeenCalledWith('business-hours')
  })

  it('renders RouterView when all required permissions are present', () => {
    const wrapper = mount(Main, baseMountOpts)
    expect(wrapper.find('.rv').exists()).toBe(true)
    expect(replaceFn).not.toHaveBeenCalled()
  })

  it('redirects to 404 when "admin.organization" is missing', () => {
    myAllowedModulesRef.value = ['admin', 'admin.organization.business_hours']
    mount(Main, baseMountOpts)
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when "admin.organization.business_hours" is missing', () => {
    myAllowedModulesRef.value = ['admin', 'admin.organization']
    mount(Main, baseMountOpts)
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when "admin" is missing', () => {
    myAllowedModulesRef.value = ['admin.organization', 'admin.organization.business_hours']
    mount(Main, baseMountOpts)
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('does NOT render RouterView when any permission is missing', () => {
    myAllowedModulesRef.value = []
    const wrapper = mount(Main, baseMountOpts)
    expect(wrapper.find('.rv').exists()).toBe(false)
  })
})
