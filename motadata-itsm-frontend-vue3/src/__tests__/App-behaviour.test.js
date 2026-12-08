import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const c = await vi.hoisted(async () => {
  const { reactive, ref } = await import('vue')
  return {
    route: reactive({ name: 'home', meta: {}, matched: [] }),
    router: { push: vi.fn(), replace: vi.fn(), currentRoute: { value: { name: 'home' } } },
    auth: reactive({
      loggedIn: false,
      isPortalLogin: false,
      user: null,
      isRtl: false,
      accessToken: null,
      init: vi.fn(),
      fingerprint: vi.fn(),
      validate: vi.fn(),
      getUser: vi.fn(),
    }),
    branding: reactive({ branding: {}, fetch: vi.fn() }),
    pref: reactive({ theme: 'light' }),
    org: ref({ defaultLanguage: undefined }),
    orgRtl: ref(false),
    modules: ref([]),
    aiEnabled: ref(false),
    fetchOrg: vi.fn(),
    license: { fetch: vi.fn() },
    msp: { init: vi.fn() },
    sso: { fetch: vi.fn() },
    secCfg: vi.fn(),
    aiCfg: vi.fn(),
    rag: vi.fn(),
    consentApi: vi.fn(),
    tenantApi: vi.fn(),
    fp: vi.fn(),
    locale: vi.fn(),
    i18n: {
      setLanguageAttribute: vi.fn(),
      updateApplicationLocale: vi.fn(),
      loadModuleTranslations: vi.fn(),
    },
  }
})

vi.mock('vue-router', () => ({
  RouterView: { name: 'RouterView', render: () => null },
  useRoute: () => c.route,
  useRouter: () => c.router,
}))
vi.mock('portal-vue', () => ({ PortalTarget: { name: 'PortalTarget', render: () => null } }))
vi.mock('ant-design-vue', () => ({
  ConfigProvider: {
    name: 'ConfigProvider',
    props: ['theme'],
    template: '<div class="cfg"><slot /></div>',
  },
  message: {
    config: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    info: vi.fn(),
  },
}))
vi.mock('@utils/fingerprint', () => ({ generateFingerprint: (...a) => c.fp(...a) }))
vi.mock('@i18n', () => ({
  default: {},
  setLanguageAttribute: (...a) => c.i18n.setLanguageAttribute(...a),
  updateApplicationLocale: (...a) => c.i18n.updateApplicationLocale(...a),
  loadModuleTranslations: (...a) => c.i18n.loadModuleTranslations(...a),
}))
vi.mock('@modules/organization/privacy-setting-api', () => ({
  getUserConsentApi: (...a) => c.consentApi(...a),
}))
vi.mock('@utils/language-map', () => ({ LANGUAGE_MAP: { fr: 'fr', en: 'en' } }))
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => c.auth }))
vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ organization: c.org, organizationIsRtl: c.orgRtl }),
  useOrganizationMethods: () => ({ fetchOrganization: (...a) => c.fetchOrg(...a) }),
}))
vi.mock('@state/branding/brandingStore', () => ({ useBrandingStore: () => c.branding }))
vi.mock('@state/license/licenseStore', () => ({ useLicenseStore: () => c.license }))
vi.mock('@/state/msp-config', () => ({ useMspConfigStore: () => c.msp }))
vi.mock('@state/sso-config/ssoConfigStore', () => ({ useSsoConfigStore: () => c.sso }))
vi.mock('@/state/preference', () => ({ usePreferenceStore: () => c.pref }))
vi.mock('@/state/user-security-config/helpers', () => ({
  useUserSecurityConfigMethods: () => ({ fetchUserSecurityConfigs: (...a) => c.secCfg(...a) }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceMethods: () => ({ fetchAllAiConfigs: (...a) => c.aiCfg(...a) }),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: c.modules }),
}))
vi.mock('@/state/ai-governance/helpers', () => ({
  useAiGovernanceComputed: () => ({ isAiEnabled: c.aiEnabled }),
}))
vi.mock('@state/preference/api', () => ({ getTenantPreferenceApi: (...a) => c.tenantApi(...a) }))
vi.mock(
  '@/modules/ai-management/views/knowledge/components/website-crawling/useRagCrawling',
  () => ({
    useRagCrawling: () => ({ startListening: (...a) => c.rag(...a) }),
  })
)
vi.mock('@/components/ai-chatbot/AiChatbot.vue', () => ({
  __esModule: true,
  default: {
    name: 'AiChatbot',
    props: ['getHeaders', 'showFloatingButton'],
    template: '<div class="ai-bot" />',
  },
}))
vi.mock('@views/layouts/login-layout.vue', () => ({
  __esModule: true,
  default: { name: 'LoginLayout', template: '<div class="login-layout"><slot /></div>' },
}))
vi.mock('@views/layouts/main.vue', () => ({
  __esModule: true,
  default: { name: 'MainLayout', template: '<div class="main-layout"><slot /></div>' },
}))
vi.mock('@views/layouts/support-portal-layout.vue', () => ({
  __esModule: true,
  default: { name: 'PortalLayout', template: '<div class="portal-layout"><slot /></div>' },
}))
vi.mock('moment', () => ({ default: { locale: (...a) => c.locale(...a) } }))
vi.mock('@/constants', () => ({ default: { AI_STUDIO: 'ai_studio' } }))

import App from '@/App.vue'

const wrappers = []
const settle = async () => {
  for (let i = 0; i < 8; i++) await flushPromises()
}
let errors

function mountApp() {
  const w = mount(App, {
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: { ConfigProvider: { props: ['theme'], template: '<div class="cfg"><slot /></div>' } },
    },
  })
  wrappers.push(w)
  return w
}

beforeEach(() => {
  errors = []
  Object.assign(c.route, { name: 'home', meta: {}, matched: [] })
  c.router.currentRoute.value = { name: 'home' }
  Object.assign(c.auth, {
    loggedIn: false,
    isPortalLogin: false,
    user: null,
    isRtl: false,
    accessToken: null,
  })
  c.branding.branding = {}
  c.pref.theme = 'light'
  c.org.value = { defaultLanguage: undefined }
  c.orgRtl.value = false
  c.modules.value = []
  c.aiEnabled.value = false
  for (const fn of [
    c.router.push,
    c.router.replace,
    c.auth.init,
    c.auth.fingerprint,
    c.auth.validate,
    c.auth.getUser,
    c.branding.fetch,
    c.fetchOrg,
    c.license.fetch,
    c.msp.init,
    c.sso.fetch,
    c.secCfg,
    c.aiCfg,
    c.rag,
    c.consentApi,
    c.tenantApi,
    c.fp,
    c.locale,
    ...Object.values(c.i18n),
  ]) {
    fn.mockReset().mockResolvedValue(undefined)
  }
  c.consentApi.mockResolvedValue({ enabled: false })
  c.tenantApi.mockResolvedValue({})
  c.fp.mockResolvedValue('fp')
  document.body.className = ''
  document.body.removeAttribute('data-theme')
  document.title = ''
  window.history.pushState(null, '', '/')
})
afterEach(async () => {
  wrappers.splice(0).forEach((w) => w.unmount())
  expect(errors).toEqual([])
})

describe('App.vue behaviour', () => {
  describe('layout selection', () => {
    it.each([
      ['LoginLayout', '.login-layout'],
      ['SupportPortalLayout', '.portal-layout'],
      ['Layout', '.main-layout'],
      [undefined, '.main-layout'],
      ['Unknown', '.main-layout'],
    ])('route layout %s renders %s', async (layout, selector) => {
      c.route.meta = layout ? { layout } : {}
      const w = mountApp()
      await settle()
      expect(w.find(selector).exists()).toBe(true)
    })

    it('hides everything until initialisation finishes', async () => {
      let release
      c.fp.mockReturnValue(new Promise((r) => (release = r)))
      const w = mountApp()
      await flushPromises()
      expect(w.find('.main-layout').exists()).toBe(false)
      release('fp')
      await settle()
      expect(w.find('.main-layout').exists()).toBe(true)
    })

    it.each([
      ['logged out', false, [], 'LoginLayout'],
      ['logged in', true, [], 'Layout'],
      [
        'logged in with a matched layout',
        true,
        [{ meta: {} }, { meta: { layout: 'SupportPortalLayout' } }],
        'SupportPortalLayout',
      ],
      ['logged out with a matched layout', false, [{ meta: { layout: 'Layout' } }], 'Layout'],
    ])('tracks the page layout when %s', async (_n, loggedIn, matched, expected) => {
      c.auth.loggedIn = loggedIn
      c.route.matched = matched
      const w = mountApp()
      await settle()
      expect(w.vm.$.setupState.layout).toBe(expected)
    })

    it('leaves the layout alone while the route has no name', async () => {
      c.route.name = undefined
      const w = mountApp()
      await settle()
      expect(w.vm.$.setupState.layout).toBeNull()
      expect(document.title).toBe('')
    })
  })

  describe('document title', () => {
    it.each([
      [
        'technician with a route title',
        {},
        { technicianPortalTitle: 'Desk' },
        'Page',
        'Desk - Page',
      ],
      ['route title function', {}, { technicianPortalTitle: 'Desk' }, () => 'Fn', 'Desk - Fn'],
      ['route title without a brand', {}, {}, 'Page', 'Page'],
      [
        'technician without a route title',
        {},
        { technicianPortalTitle: 'Desk' },
        undefined,
        'Desk',
      ],
      ['technician with nothing configured', {}, {}, undefined, 'ServiceOps'],
      [
        'portal user',
        { isPortalLogin: true },
        { name: 'Acme', customerPortalTitle: 'Help' },
        undefined,
        'Acme - Help',
      ],
      [
        'portal user with defaults',
        { isPortalLogin: true },
        {},
        undefined,
        'ServiceOps - Support Portal',
      ],
      [
        'portal user with a route title',
        { isPortalLogin: true },
        { name: 'Acme' },
        'Tickets',
        'Acme - Tickets',
      ],
    ])('%s', async (_n, auth, branding, routeTitle, expected) => {
      Object.assign(c.auth, auth)
      c.branding.branding = branding
      c.route.meta = routeTitle ? { title: routeTitle } : {}
      mountApp()
      await settle()
      expect(document.title).toBe(expected)
    })

    it('refreshes the title when branding changes', async () => {
      mountApp()
      await settle()
      expect(document.title).toBe('ServiceOps')
      c.branding.branding = { technicianPortalTitle: 'New Desk' }
      await settle()
      expect(document.title).toBe('New Desk')
    })
  })

  describe('theme and direction', () => {
    it('applies the dark theme attribute and removes it for others', async () => {
      c.pref.theme = 'dark_theme'
      mountApp()
      await settle()
      expect(document.body.getAttribute('data-theme')).toBe('dark-theme')
      c.pref.theme = 'light'
      await settle()
      expect(document.body.hasAttribute('data-theme')).toBe(false)
    })

    it('passes the design tokens to the config provider', async () => {
      const w = mountApp()
      await settle()
      expect(w.find('.cfg').exists()).toBe(true)
      expect(w.vm.$.setupState.antdTheme.token.colorText).toBe('var(--page-text-color)')
    })

    it.each([
      ['logged-in user with rtl language', { loggedIn: true, isRtl: true }, false, true],
      ['logged-in user with ltr language', { loggedIn: true, isRtl: false }, true, false],
    ])('%s', async (_n, auth, orgRtl, expected) => {
      Object.assign(c.auth, auth)
      c.orgRtl.value = orgRtl
      document.body.classList.add('rtl')
      if (expected) document.body.classList.remove('rtl')
      mountApp()
      await settle()
      expect(document.body.classList.contains('rtl')).toBe(expected)
    })

    it('visitors follow the organisation direction', async () => {
      c.orgRtl.value = true
      mountApp()
      await settle()
      expect(document.body.classList.contains('rtl')).toBe(true)
      c.orgRtl.value = false
      await settle()
      expect(document.body.classList.contains('rtl')).toBe(false)
    })

    it('flips the logged-in direction when the user language changes', async () => {
      c.auth.loggedIn = true
      mountApp()
      await settle()
      c.auth.isRtl = true
      await settle()
      expect(document.body.classList.contains('rtl')).toBe(true)
      c.auth.isRtl = false
      await settle()
      expect(document.body.classList.contains('rtl')).toBe(false)
    })
  })

  describe('organisation language for visitors', () => {
    it('loads the mapped locale', async () => {
      c.org.value = { defaultLanguage: 'fr' }
      mountApp()
      await settle()
      expect(c.i18n.updateApplicationLocale).toHaveBeenCalledWith('fr')
      expect(c.locale).toHaveBeenCalledWith('fr')
    })

    it.each([
      ['an unmapped language', false, 'xx'],
      ['a signed-in user', true, 'fr'],
    ])('ignores %s', async (_n, loggedIn, lang) => {
      c.auth.loggedIn = loggedIn
      c.org.value = { defaultLanguage: lang }
      mountApp()
      await settle()
      expect(c.locale).not.toHaveBeenCalledWith(lang)
    })
  })

  describe('user consent', () => {
    it('sends users who must consent to the consent page', async () => {
      c.consentApi.mockResolvedValue({ enabled: true })
      c.auth.loggedIn = true
      c.auth.user = { id: 1, consentAcceptedTime: 0 }
      mountApp()
      await settle()
      c.auth.user = { id: 2, consentAcceptedTime: 0 }
      await settle()
      expect(c.router.push).toHaveBeenCalledWith({ name: 'auth.user-consent' })
    })

    it('does not redirect when consent is disabled or the user already sits on the consent page', async () => {
      c.auth.user = { id: 1 }
      mountApp()
      await settle()
      expect(c.router.push).not.toHaveBeenCalled()
      c.consentApi.mockResolvedValue({ enabled: true })
      c.router.currentRoute.value = { name: 'auth.user-consent' }
      c.auth.user = { id: 3 }
      await settle()
      expect(c.router.push).not.toHaveBeenCalled()
    })

    it('treats a consent API failure as disabled', async () => {
      c.consentApi.mockRejectedValue(new Error('x'))
      c.auth.user = { id: 1 }
      mountApp()
      await settle()
      expect(c.router.push).not.toHaveBeenCalled()
      expect(c.router.replace).not.toHaveBeenCalled()
    })
  })

  describe('start-up', () => {
    it('visitors load auth translations in English and keep the page ready', async () => {
      const w = mountApp()
      await settle()
      expect(c.auth.init).toHaveBeenCalled()
      expect(c.auth.fingerprint).toHaveBeenCalledWith('fp')
      expect(c.i18n.loadModuleTranslations).toHaveBeenCalledWith('auth-module', 'en')
      expect(c.i18n.setLanguageAttribute).toHaveBeenCalledWith('en')
      expect(c.locale).toHaveBeenCalledWith('en')
      expect(c.branding.fetch).toHaveBeenCalledWith({ force: true })
      expect(c.license.fetch).toHaveBeenCalled()
      expect(c.auth.validate).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it('stays blank when fingerprint login fails', async () => {
      c.auth.fingerprint.mockRejectedValue(new Error('no'))
      const w = mountApp()
      await settle()
      expect(c.branding.fetch).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it('signed-in users load locale, validate, security config, msp and sso', async () => {
      c.auth.loggedIn = true
      c.auth.user = { userLanguage: 'fr' }
      const w = mountApp()
      await settle()
      expect(c.i18n.loadModuleTranslations).not.toHaveBeenCalled()
      expect(c.i18n.updateApplicationLocale).toHaveBeenCalledWith('en')
      expect(c.i18n.updateApplicationLocale).toHaveBeenCalledWith('fr')
      expect(c.locale).toHaveBeenCalledWith('fr')
      expect(c.auth.fingerprint).not.toHaveBeenCalled()
      expect(c.auth.validate).toHaveBeenCalled()
      expect(c.secCfg).toHaveBeenCalled()
      expect(c.auth.getUser).toHaveBeenCalled()
      expect(c.msp.init).toHaveBeenCalled()
      expect(c.sso.fetch).toHaveBeenCalled()
      expect(c.aiCfg).toHaveBeenCalled()
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it('a user language with no mapping keeps the default locale', async () => {
      c.auth.loggedIn = true
      c.auth.user = { userLanguage: 'zz' }
      mountApp()
      await settle()
      expect(c.locale).not.toHaveBeenCalledWith('zz')
    })

    it('does not block start-up when security config, msp or sso fail', async () => {
      c.auth.loggedIn = true
      c.auth.user = {}
      c.secCfg.mockRejectedValue(new Error('x'))
      c.msp.init.mockRejectedValue(new Error('x'))
      c.sso.fetch.mockRejectedValue(new Error('x'))
      c.fetchOrg.mockRejectedValue(new Error('x'))
      c.branding.fetch.mockRejectedValue(new Error('x'))
      c.license.fetch.mockRejectedValue(new Error('x'))
      c.aiCfg.mockRejectedValue(new Error('x'))
      const w = mountApp()
      await settle()
      expect(w.vm.$.setupState.loading).toBe(false)
      expect(c.sso.fetch).toHaveBeenCalled()
    })

    it.each(['/404', '/activate', '/register'])(
      'skips data loading on the %s page',
      async (path) => {
        window.history.pushState(null, '', path)
        const w = mountApp()
        await settle()
        expect(c.branding.fetch).not.toHaveBeenCalled()
        expect(w.vm.$.setupState.loading).toBe(false)
      }
    )
  })

  describe('start-up failures', () => {
    const failWith = async (response) => {
      c.fetchOrg.mockResolvedValue(undefined)
      c.license.fetch.mockResolvedValue(undefined)
      c.consentApi.mockResolvedValue({ enabled: false })
      c.i18n.loadModuleTranslations.mockRejectedValue(Object.assign(new Error('x'), { response }))
      const w = mountApp()
      await settle()
      return w
    }

    it.each([
      ['a server error', { status: 500, data: { code: 'other' } }, { name: '404' }, 'replace'],
      [
        'an expired session code',
        { status: 401, data: { code: 'FAuthx16.template' } },
        { name: 'auth.login' },
        'replace',
      ],
    ])('%s routes to the right page', async (_n, response, target) => {
      const w = await failWith(response)
      expect(c.router.replace).toHaveBeenCalledWith(target)
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it.each([
      ['forbidden', { status: 403, data: { code: 'x' } }],
      ['template 13', { status: 500, data: { code: 'FAuthx13.template' } }],
      ['no body', { status: 500 }],
    ])('does not redirect on %s', async (_n, response) => {
      const w = await failWith(response)
      expect(c.router.replace).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.loading).toBe(false)
    })

    it('does not redirect for errors without a response', async () => {
      c.i18n.loadModuleTranslations.mockRejectedValue(new Error('network'))
      const w = mountApp()
      await settle()
      expect(c.router.replace).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.loading).toBe(false)
    })
  })

  describe('login in the same tab', () => {
    it('runs the post-login initialisation in order and tolerates failures', async () => {
      const w = mountApp()
      await settle()
      for (const fn of [
        c.aiCfg,
        c.rag,
        c.auth.validate,
        c.branding.fetch,
        c.license.fetch,
        c.fetchOrg,
        c.secCfg,
        c.auth.getUser,
        c.msp.init,
      ])
        fn.mockClear()
      c.secCfg.mockRejectedValue(new Error('x'))
      c.msp.init.mockRejectedValue(new Error('x'))
      c.auth.loggedIn = true
      await settle()
      expect(c.aiCfg).toHaveBeenCalled()
      expect(c.rag).toHaveBeenCalled()
      expect(c.auth.validate).toHaveBeenCalled()
      expect(c.branding.fetch).toHaveBeenCalledWith({ force: true })
      expect(c.license.fetch).toHaveBeenCalled()
      expect(c.fetchOrg).toHaveBeenCalled()
      expect(c.secCfg).toHaveBeenCalled()
      expect(c.auth.getUser).not.toHaveBeenCalled()
      expect(c.msp.init).toHaveBeenCalled()
      expect(w.exists()).toBe(true)
    })

    it('does nothing when the user logs out', async () => {
      c.auth.loggedIn = true
      mountApp()
      await settle()
      c.rag.mockClear()
      c.auth.loggedIn = false
      await settle()
      expect(c.rag).not.toHaveBeenCalled()
    })
  })

  describe('AI chatbot', () => {
    it.each([
      ['signed out', false, ['ai_studio'], true, false],
      ['no AI Studio licence', true, [], true, false],
      ['AI disabled by governance', true, ['ai_studio'], false, false],
      ['everything enabled', true, ['ai_studio'], true, true],
    ])('%s', async (_n, loggedIn, modules, aiEnabled, shown) => {
      c.auth.loggedIn = loggedIn
      c.modules.value = modules
      c.aiEnabled.value = aiEnabled
      const w = mountApp()
      await settle()
      expect(w.find('.ai-bot').exists()).toBe(shown)
    })

    it('hands the chatbot a bearer header only when a token exists', async () => {
      c.auth.loggedIn = true
      c.modules.value = ['ai_studio']
      c.aiEnabled.value = true
      const w = mountApp()
      await settle()
      const bot = w.findComponent({ name: 'AiChatbot' })
      expect(bot.props('showFloatingButton')).toBe(false)
      expect(bot.props('getHeaders')()).toEqual({})
      c.auth.accessToken = 'tok'
      expect(bot.props('getHeaders')()).toEqual({ Authorization: 'Bearer tok' })
    })

    it('treats an unavailable module list as unlicensed', async () => {
      c.modules.value = undefined
      const w = mountApp()
      await settle()
      expect(w.vm.$.setupState.hasAiStudioLicense).toBe(false)
    })
  })

  describe('font family', () => {
    it('applies the personal font without asking the tenant', async () => {
      c.auth.loggedIn = true
      c.auth.user = { userFontFamily: 'roboto' }
      mountApp()
      await settle()
      expect(c.tenantApi).not.toHaveBeenCalled()
      expect(document.documentElement.style.getPropertyValue('--app-font-family')).toContain(
        'Roboto'
      )
    })

    it('ignores a failing tenant preference request', async () => {
      c.tenantApi.mockRejectedValue(new Error('x'))
      mountApp()
      await settle()
      expect(c.tenantApi).toHaveBeenCalled()
    })
  })
})
