import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: vi.fn(() => Promise.resolve({ enableAutoUnistalltionSoftware: false, softwareAutoUnistallTime: 0, softwareAutoUnistallTimeUnit: 'days' })),
  updateTenantPrefrencesApi: vi.fn(() => Promise.resolve({})),
}))

import AutoUninstallationPolicySetting from '@/modules/asset-management/components/auto-uninstallation-policy/auto-uninstallation-policy-setting.vue'

describe('AutoUninstallationPolicySetting', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AutoUninstallationPolicySetting, {
      props: { placement: 'bottomLeft' },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts placement prop with default bottomLeft', () => {
    expect(wrapper.props('placement')).toBe('bottomLeft')
  })

  it('has hide function', () => {
    expect(typeof wrapper.vm.hide).toBe('function')
  })

  it('validation rules computed for days unit returns correct range', () => {
    wrapper.vm.formData = { softwareAutoUnistallTimeUnit: 'days' }
    const rules = wrapper.vm.softwareAutoUnistallTimeValidations
    expect(rules.min_value).toBe(1)
    expect(rules.max_value).toBe(10)
  })

  it('validation rules computed for hours unit returns correct range', () => {
    wrapper.vm.formData = { softwareAutoUnistallTimeUnit: 'hours' }
    const rules = wrapper.vm.softwareAutoUnistallTimeValidations
    expect(rules.min_value).toBe(1)
    expect(rules.max_value).toBe(240)
  })
})
