import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: { public: true },
  name: 'auth.forgot-password',
  path: '/forgot-password',
}))

const mockBranding = vi.hoisted(() => ({
  value: { pagesCustomization: [], name: 'Test' },
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: mockBranding.value,
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
}))

import ForgotPassword from '../forgot-password.vue'

// ── Helpers ─────────────────────────────────────────────────────────────────

const mountOptions = {
  global: {
    stubs: {
      SystemForgotPassword: { template: '<div class="system-forgot-password" />' },
      CustomForgotPassword: {
        template: '<div class="custom-forgot-password" />',
        props: ['pageContent'],
      },
    },
  },
}

describe('ForgotPassword.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockBranding.value = { pagesCustomization: [], name: 'Test' }
  })

  it('renders SystemForgotPassword by default', () => {
    const wrapper = shallowMount(ForgotPassword, mountOptions)
    expect(wrapper.find('.system-forgot-password').exists()).toBe(true)
    expect(wrapper.find('.custom-forgot-password').exists()).toBe(false)
  })

  it('renders CustomForgotPassword when branding has page_forgot_password enabled', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_forgot_password', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(ForgotPassword, mountOptions)
    await nextTick()

    expect(wrapper.find('.custom-forgot-password').exists()).toBe(true)
    expect(wrapper.find('.system-forgot-password').exists()).toBe(false)
  })

  it('stays system when QUERY_STRING_TEXT query param is "true"', async () => {
    mockRoute.query = { isStaticPage: 'true' }
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_forgot_password', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(ForgotPassword, mountOptions)
    await nextTick()

    expect(wrapper.find('.system-forgot-password').exists()).toBe(true)
    expect(wrapper.find('.custom-forgot-password').exists()).toBe(false)
  })

  it('reverts to system when branding page is not enabled', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_forgot_password', enabled: false, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(ForgotPassword, mountOptions)
    await nextTick()

    expect(wrapper.find('.system-forgot-password').exists()).toBe(true)
    expect(wrapper.find('.custom-forgot-password').exists()).toBe(false)
  })
})

describe('ForgotPassword — branding fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockBranding.value = { pagesCustomization: [], name: 'Test' }
  })

  it('falls back to an empty branding object when the store has none', () => {
    mockBranding.value = null
    const wrapper = shallowMount(ForgotPassword, mountOptions)
    expect(wrapper.vm.$.setupState.branding).toEqual({})
    expect(wrapper.find('.system-forgot-password').exists()).toBe(true)
  })

  it('stays on the system page when pagesCustomization is not an array', async () => {
    mockBranding.value = { pagesCustomization: 'not-an-array', name: 'Test' }
    const wrapper = shallowMount(ForgotPassword, mountOptions)
    await nextTick()
    expect(wrapper.vm.$.setupState.isCustom).toBe(false)
    expect(wrapper.find('.system-forgot-password').exists()).toBe(true)
    expect(wrapper.find('.custom-forgot-password').exists()).toBe(false)
  })

  it('stays on the system page when pagesCustomization is absent', async () => {
    mockBranding.value = { name: 'Test' }
    const wrapper = shallowMount(ForgotPassword, mountOptions)
    await nextTick()
    expect(wrapper.vm.$.setupState.isCustom).toBe(false)
    expect(wrapper.find('.system-forgot-password').exists()).toBe(true)
  })
})
