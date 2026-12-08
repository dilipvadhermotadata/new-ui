import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('./custom-sso-config-list.vue', () => ({
  default: { name: 'CustomSsoConfigList', template: '<div />' },
}))

vi.mock('./custom-sso-user-import-list.vue', () => ({
  default: { name: 'CustomSsoUserImportList', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import CustomSsoConfiguration from '../custom-sso-configuration.vue'

const stubs = {
  AdminPage: true,
  FlotoFixedView: true,
  MTab: true,
  MTabPane: true,
  FlotoScrollView: true,
  CustomSsoConfigList: true,
  CustomSsoUserImportList: true,
}

describe('CustomSsoConfiguration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSsoConfiguration, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults currentTab to login_provider', () => {
    const wrapper = shallowMount(CustomSsoConfiguration, { global: { stubs } })
    expect(wrapper.vm.currentTab).toBe('login_provider')
  })

  it('renders AdminPage wrapper', () => {
    const wrapper = shallowMount(CustomSsoConfiguration, { global: { stubs } })
    expect(wrapper.html()).toContain('admin-page-stub')
  })

  it('renders FlotoFixedView', () => {
    const wrapper = shallowMount(CustomSsoConfiguration, { global: { stubs } })
    expect(wrapper.html()).toContain('floto-fixed-view-stub')
  })
})
