import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({
    enableMsp: { value: true },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('../components/support-portal-list.vue', () => ({
  default: { name: 'SupportPortalList', template: '<div />' },
}))

vi.mock('../components/support-portal-settings.vue', () => ({
  default: { name: 'SupportPortalSettings', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SupportPortal from '../support-portal.vue'

const stubs = {
  AdminPage: true,
  FlotoFixedView: true,
  MTab: true,
  MTabPane: true,
  FlotoScrollView: true,
  SupportPortalList: true,
  SupportPortalSettings: true,
}

describe('SupportPortal', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SupportPortal, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('enableMsp computed is exposed', () => {
    const wrapper = shallowMount(SupportPortal, { global: { stubs } })
    expect(wrapper.vm.enableMsp).toBeDefined()
  })

  it('defaults currentTabKey to support_portals', () => {
    const wrapper = shallowMount(SupportPortal, { global: { stubs } })
    expect(wrapper.vm.currentTabKey).toBe('support_portals')
  })

  it('renders AdminPage wrapper', () => {
    const wrapper = shallowMount(SupportPortal, { global: { stubs } })
    expect(wrapper.html()).toContain('admin-page-stub')
  })
})
