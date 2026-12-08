import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({
    fetchTechnicians: vi.fn(() => Promise.resolve([])),
  }),
}))

vi.mock('./sso-config-list.vue', () => ({
  default: { name: 'SsoConfigList', template: '<div />' },
}))

vi.mock('./sso-preference.vue', () => ({
  default: { name: 'SsoPreference', template: '<div />' },
}))

vi.mock('./sso-user-import-list.vue', () => ({
  default: { name: 'SsoUserImportList', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SsoConfiguration from '../sso-configuration.vue'

const stubs = {
  AdminPage: true,
  FlotoFixedView: true,
  MTab: true,
  MTabPane: true,
  FlotoScrollView: true,
  SsoConfigList: true,
  SsoPreference: true,
  SsoUserImportList: true,
}

describe('SsoConfiguration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SsoConfiguration, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults currentTab to identity_provider', () => {
    const wrapper = shallowMount(SsoConfiguration, { global: { stubs } })
    expect(wrapper.vm.currentTab).toBe('identity_provider')
  })

  it('renders AdminPage wrapper', () => {
    const wrapper = shallowMount(SsoConfiguration, { global: { stubs } })
    expect(wrapper.html()).toContain('admin-page-stub')
  })

  it('renders FlotoFixedView', () => {
    const wrapper = shallowMount(SsoConfiguration, { global: { stubs } })
    expect(wrapper.html()).toContain('floto-fixed-view-stub')
  })
})
