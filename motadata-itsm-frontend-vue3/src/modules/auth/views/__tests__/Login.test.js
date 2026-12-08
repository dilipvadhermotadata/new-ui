import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  resolve: vi.fn(() => ({ href: '/' })),
}))

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: { public: true },
  name: 'auth.login',
  path: '/login',
}))

const mockBranding = vi.hoisted(() => ({
  value: { pagesCustomization: [], name: 'Test' },
}))

const mockSsoFetch = vi.fn().mockResolvedValue({})

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: mockBranding.value,
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@state/sso-config', () => ({
  useSsoConfigStore: () => ({
    fetch: mockSsoFetch,
    ssoConfig: { ssoEnabled: false },
  }),
}))

vi.mock('@src/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
}))

vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
}))

import LoginView from '../Login.vue'

// ── Test suite ──────────────────────────────────────────────────────────────

const mountOptions = {
  global: {
    stubs: {
      SystemLogin: { template: '<div class="system-login" />' },
      CustomLogin: { template: '<div class="custom-login" />', props: ['pageContent'] },
    },
  },
}

describe('Login.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockBranding.value = { pagesCustomization: [], name: 'Test' }
  })

  it('renders SystemLogin by default (isCustom=false)', () => {
    const wrapper = shallowMount(LoginView, mountOptions)
    expect(wrapper.find('.system-login').exists()).toBe(true)
    expect(wrapper.find('.custom-login').exists()).toBe(false)
  })

  it('renders CustomLogin when branding has page_login enabled with content', async () => {
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_login', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(LoginView, mountOptions)
    await nextTick()

    expect(wrapper.find('.custom-login').exists()).toBe(true)
    expect(wrapper.find('.system-login').exists()).toBe(false)
  })

  it('stays system when QUERY_STRING_TEXT query param is "true"', async () => {
    mockRoute.query = { isStaticPage: 'true' }
    mockBranding.value = {
      pagesCustomization: [
        { pageType: 'page_login', enabled: true, pageContent: '<h1>Custom</h1>' },
      ],
      name: 'Test',
    }

    const wrapper = shallowMount(LoginView, mountOptions)
    await nextTick()

    expect(wrapper.find('.system-login').exists()).toBe(true)
    expect(wrapper.find('.custom-login').exists()).toBe(false)
  })

  it('calls ssoConfigStore.fetch on mount', () => {
    shallowMount(LoginView, mountOptions)
    expect(mockSsoFetch).toHaveBeenCalledTimes(1)
  })
})
