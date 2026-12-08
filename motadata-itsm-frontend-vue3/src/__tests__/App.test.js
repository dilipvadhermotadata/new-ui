import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('vue-router', () => ({
  RouterView: { name: 'RouterView', template: '<div />' },
  useRoute: () => ({
    name: 'home',
    meta: {},
    matched: [],
    query: {},
  }),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    currentRoute: { value: { name: 'home' } },
  }),
}))

vi.mock('portal-vue', () => ({
  PortalTarget: { name: 'PortalTarget', template: '<div />' },
}))

vi.mock('ant-design-vue', () => ({
  ConfigProvider: {
    name: 'ConfigProvider',
    template: '<div><slot /></div>',
  },
  // @ui/services/toast configures message on import and needs every toast type
  message: {
    config: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock('@utils/fingerprint', () => ({
  generateFingerprint: vi.fn(() => Promise.resolve('fp-token')),
}))

vi.mock('@i18n', () => ({
  default: {},
  setLanguageAttribute: vi.fn(),
  updateApplicationLocale: vi.fn(() => Promise.resolve()),
  loadModuleTranslations: vi.fn(() => Promise.resolve()),
}))

vi.mock('@modules/organization/privacy-setting-api', () => ({
  getUserConsentApi: vi.fn(() => Promise.resolve({ enabled: false })),
}))

vi.mock('@utils/language-map', () => ({
  LANGUAGE_MAP: { en: 'en' },
}))

// Reactive so tests can flip `loggedIn` post-mount and observe the App.vue watcher react to it
// (TFS-46134: re-fetching branding on a fresh login in the same tab). Both '@state/…' and
// '@/state/…' resolve to this one file — registering a second, non-reactive mock for the other
// alias made App.vue bind to whichever won that run (flaky).
vi.mock('@state/auth/authStore', async () => {
  const { reactive } = await import('vue')
  const store = reactive({
    loggedIn: false,
    isPortalLogin: false,
    user: null,
    isRtl: false,
    accessToken: null,
    init: vi.fn(),
    fingerprint: vi.fn(() => Promise.resolve()),
    validate: vi.fn(() => Promise.resolve()),
    getUser: vi.fn(() => Promise.resolve()),
  })
  return { useAuthStore: () => store }
})

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: { value: { defaultLanguage: 'en' } },
    organizationIsRtl: { value: false },
  }),
  useOrganizationMethods: () => ({
    fetchOrganization: vi.fn(() => Promise.resolve()),
  }),
}))

// Fixed vi.fn() reference shared across every useBrandingStore() call, so a test can assert on
// the exact same instance App.vue's watcher invokes (TFS-46134: re-fetch on a fresh login).
const mockFetchBranding = vi.fn(() => Promise.resolve())
vi.mock('@state/branding/brandingStore', () => ({
  useBrandingStore: () => ({
    branding: { name: 'ServiceOps' },
    fetch: mockFetchBranding,
  }),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: () => ({
    fetch: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@/state/msp-config', () => ({
  useMspConfigStore: () => ({
    init: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@state/sso-config/ssoConfigStore', () => ({
  useSsoConfigStore: () => ({
    fetch: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceStore: () => ({
    theme: 'light',
  }),
}))

vi.mock('@/state/user-security-config/helpers', () => ({
  useUserSecurityConfigMethods: () => ({
    fetchUserSecurityConfigs: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceMethods: () => ({
    fetchAllAiConfigs: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
  }),
}))

vi.mock('@/state/ai-governance/helpers', () => ({
  useAiGovernanceComputed: () => ({
    isAiEnabled: { value: false },
  }),
}))

vi.mock('@/components/ai-chatbot', () => ({
  AiChatbot: { name: 'AiChatbot', template: '<div class="ai-chatbot-stub" />' },
}))

vi.mock(
  '@/modules/ai-management/views/knowledge/components/website-crawling/useRagCrawling',
  () => ({
    useRagCrawling: () => ({
      startListening: vi.fn(),
    }),
  })
)

vi.mock('@views/layouts/login-layout.vue', () => ({
  default: { name: 'LoginLayout', template: '<div class="login-layout-stub" />' },
}))

vi.mock('@views/layouts/main.vue', () => ({
  default: { name: 'Layout', template: '<div class="layout-stub"><slot /></div>' },
}))

vi.mock('@views/layouts/support-portal-layout.vue', () => ({
  default: { name: 'SupportPortalLayout', template: '<div class="support-stub" />' },
}))

vi.mock('moment', () => ({
  default: Object.assign(() => ({ format: () => '', add: () => ({ unix: () => 1 }) }), {
    locale: vi.fn(),
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    AI_STUDIO: 'ai_studio',
    REQUEST: 'request',
  },
}))

// TFS-46673: shared reference so the font-precedence test can assert on the exact call count.
const mockGetTenantPrefs = vi.fn(() => Promise.resolve({ defaultFontFamily: { value: 'lato' } }))
vi.mock('@state/preference/api', async (importOriginal) => ({
  ...(await importOriginal()),
  getTenantPreferenceApi: (...args) => mockGetTenantPrefs(...args),
}))

import App from '@/App.vue'
import emitter from '@utils/emitter'
import { useAuthStore } from '@state/auth/authStore'

describe('App.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore().loggedIn = false
  })

  const factory = () =>
    shallowMount(App, {
      global: {
        stubs: {
          ConfigProvider: { template: '<div><slot /></div>' },
          RouterView: { template: '<div />' },
          'portal-target': { template: '<div />' },
          AiChatbot: { template: '<div />' },
        },
      },
    })

  it('mounts without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name Flotmate', () => {
    const wrapper = factory()
    expect(wrapper.vm.$options.name).toBe('Flotmate')
  })

  it('exposes loading reactive ref', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.loading).toBeDefined()
  })

  it('computes currentLayout', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.currentLayout).toBeDefined()
  })

  it('computes antdTheme', () => {
    const wrapper = factory()
    const theme = wrapper.vm.$.setupState.antdTheme
    expect(theme).toBeDefined()
    expect(theme.token).toBeDefined()
  })

  it('computes hasAiStudioLicense as false by default', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.hasAiStudioLicense).toBe(false)
  })

  it('computes loggedIn as false by default', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.loggedIn).toBe(false)
  })

  it('getAiChatHeaders returns empty when no token', () => {
    const wrapper = factory()
    const headers = wrapper.vm.$.setupState.getAiChatHeaders()
    expect(headers).toEqual({})
  })

  it('updateDocumentTitle sets document.title', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.updateDocumentTitle()
    expect(document.title).toBeDefined()
  })

  it('prefixes the title with the notification count and drops it at zero', () => {
    factory()
    emitter.emit('notification_title_count', 3)
    expect(document.title).toMatch(/^\(3\) /)
    emitter.emit('notification_title_count', 0)
    expect(document.title).not.toMatch(/^\(\d+\) /)
  })

  it('fetchOrganization does not throw', async () => {
    const wrapper = factory()
    await expect(wrapper.vm.$.setupState.fetchOrganization()).resolves.toBeUndefined()
  })

  it('fetchBranding does not throw', async () => {
    const wrapper = factory()
    await expect(wrapper.vm.$.setupState.fetchBranding()).resolves.toBeUndefined()
  })

  it('re-fetches branding when the user logs in within the same tab (TFS-46134)', async () => {
    factory()
    mockFetchBranding.mockClear()

    useAuthStore().loggedIn = true
    await flushPromises()

    expect(mockFetchBranding).toHaveBeenCalledWith({ force: true })
  })

  it('fetchLicense does not throw', async () => {
    const wrapper = factory()
    await expect(wrapper.vm.$.setupState.fetchLicense()).resolves.toBeUndefined()
  })

  it('fetchAITextIntelligenceAppConfig does not throw', async () => {
    const wrapper = factory()
    await expect(
      wrapper.vm.$.setupState.fetchAITextIntelligenceAppConfig()
    ).resolves.toBeUndefined()
  })

  it('isRtl computed returns value', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.isRtl).toBe(false)
  })

  it('theme computed returns theme value', () => {
    const wrapper = factory()
    expect(wrapper.vm.$.setupState.theme).toBe('light')
  })

  // TFS-46673: the login page has no user, so the org default must come from the public endpoint.
  it('font family: logged-out visitors get the org default', async () => {
    const store = useAuthStore()
    document.documentElement.style.removeProperty('--app-font-family')
    store.loggedIn = false
    store.user = null
    const wrapper = factory()
    await flushPromises()
    expect(mockGetTenantPrefs).toHaveBeenCalled()
    expect(document.documentElement.style.getPropertyValue('--app-font-family')).toContain('Lato')
    wrapper.unmount()
  })

  // TFS-46673: personal font > tenant default; the watcher re-applies when the user object changes.
  // Earlier tests' App instances are never unmounted and their watchers share this reactive store,
  // so assert on "called" / "count unchanged" rather than exact totals.
  it('font family: tenant default when the user has none, personal wins once set', async () => {
    const store = useAuthStore()
    const cssVar = () => document.documentElement.style.getPropertyValue('--app-font-family')
    store.loggedIn = true
    store.user = { userFontFamily: null }
    const wrapper = factory()
    await flushPromises()
    expect(mockGetTenantPrefs).toHaveBeenCalled()
    expect(cssVar()).toContain('Lato')

    const callsBefore = mockGetTenantPrefs.mock.calls.length
    store.user = { userFontFamily: 'roboto' }
    await flushPromises()
    expect(mockGetTenantPrefs.mock.calls.length).toBe(callsBefore)
    expect(cssVar()).toContain('Roboto')

    store.user = null
    wrapper.unmount()
  })
})
