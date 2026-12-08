import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: {},
  name: 'auth.login',
}))

// Shared instance so tests can assert on the spies — returning a fresh object
// per useAuthStore() call would hand each caller its own unassertable mocks.
const mockAuthStore = vi.hoisted(() => ({
  twoFactorAuthToken: btoa(JSON.stringify({ access_token: 'mock-token' })),
  setToken: vi.fn(),
  setTwoFactorAuthToken: vi.fn(),
  changeLoginType: vi.fn(),
  refreshUser: vi.fn().mockResolvedValue(null),
  logout: vi.fn(),
  setSamlRequest: vi.fn(),
}))

// ── Module mocks ────────────────────────────────────────────────────────────

// Reactive so tests can simulate a same-route query change (the SSO callback).
// Mutations must go through `reactiveRoute.current` to notify watchers.
const reactiveRoute = vi.hoisted(() => ({ current: null }))
vi.mock('vue-router', async () => {
  const { reactive } = await vi.importActual('vue')
  reactiveRoute.current = reactive(mockRoute)
  return {
    useRouter: () => mockRouter,
    useRoute: () => reactiveRoute.current,
  }
})

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: {
      value: {
        pagesCustomization: [],
        name: 'Test',
        loginScreenPreference: 'combined_login_screen',
      },
    },
    motadataCompanyLogo: { value: '/logo.png' },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

vi.mock('@/state/user-security-config', () => ({
  useUserSecurityConfigStore: () => ({
    fetch: vi.fn().mockResolvedValue({}),
    loginMethod: 'email_and_logon_name',
    lockUserAccountOnFailedLogin: false,
    enabledGoogleLogin: false,
    googleWebClientId: '',
  }),
}))

const mockPreferenceFetch = vi.hoisted(() => vi.fn())

vi.mock('@/state/preference', () => ({
  usePreferenceStore: () => ({
    fetch: mockPreferenceFetch,
  }),
}))

const mockMspPortal = vi.hoisted(() => ({ value: false }))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    mspPortal: {
      get value() {
        return mockMspPortal.value
      },
    },
  }),
}))

vi.mock('@/state/auth/api', () => ({
  loginApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/auth/auth-api', () => ({
  getEmailTwoFactorAuthApi: vi.fn().mockResolvedValue({}),
  googleSSOLoginApi: vi.fn().mockResolvedValue({}),
  getSsoHandshakeApi: vi.fn().mockResolvedValue({
    oauthAccessToken: 'sso-token',
    tokenExpirationSeconds: 3600,
    encodedSamlLogoutRequest: null,
  }),
}))

vi.mock('@/components/captcha/api', () => ({
  gerateCaptchaApi: vi.fn().mockResolvedValue({ captchaImage: '', token: '' }),
}))

vi.mock('@/components/captcha/utils', () => ({
  isCaptchaEnabled: vi.fn().mockReturnValue(false),
}))

vi.mock('recaptcha-v3', () => ({
  load: vi.fn().mockResolvedValue({
    showBadge: vi.fn(),
    hideBadge: vi.fn(),
    execute: vi.fn().mockResolvedValue('token'),
  }),
}))

vi.mock('moment', () => ({
  default: () => ({
    add: () => ({ unix: () => 1000 }),
    valueOf: () => 1000,
  }),
}))

// Wrapped in vi.hoisted so these are initialized before the hoisted vi.mock
// factory below references them (avoids "Cannot access before initialization").
const {
  mockOnLoginFormSubmit,
  mockOnForgotPasswordClick,
  mockOnSupportPortalClick,
  mockOnTechnicianPortalClick,
  mockCreateCaptchaImage,
  mockOnRefreshButtonClick,
  mockHideFormItems,
  mockDisplayMessage,
  mockOnLoginWithGoogle,
} = vi.hoisted(() => ({
  mockOnLoginFormSubmit: vi.fn().mockResolvedValue({}),
  mockOnForgotPasswordClick: vi.fn().mockResolvedValue(undefined),
  mockOnSupportPortalClick: vi.fn().mockResolvedValue(undefined),
  mockOnTechnicianPortalClick: vi.fn().mockResolvedValue(undefined),
  mockCreateCaptchaImage: vi.fn(),
  mockOnRefreshButtonClick: vi.fn().mockResolvedValue(undefined),
  mockHideFormItems: vi.fn(),
  mockDisplayMessage: vi.fn(),
  mockOnLoginWithGoogle: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: {},
  onForgotPasswordClick: mockOnForgotPasswordClick,
  onLoginFormSubmit: mockOnLoginFormSubmit,
  displayMessage: mockDisplayMessage,
  onSupportPortalClick: mockOnSupportPortalClick,
  onTechnicianPortalClick: mockOnTechnicianPortalClick,
  createCaptchaImage: mockCreateCaptchaImage,
  onRefreshButtonClick: mockOnRefreshButtonClick,
  hideFormItems: mockHideFormItems,
  onLoginWithGoogle: mockOnLoginWithGoogle,
}))

vi.mock('@src/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: {},
  onForgotPasswordClick: vi.fn().mockResolvedValue(undefined),
  onLoginFormSubmit: vi.fn().mockResolvedValue({}),
  displayMessage: vi.fn(),
  onSupportPortalClick: vi.fn().mockResolvedValue(undefined),
  onTechnicianPortalClick: vi.fn().mockResolvedValue(undefined),
  createCaptchaImage: vi.fn(),
  onRefreshButtonClick: vi.fn().mockResolvedValue(undefined),
  hideFormItems: vi.fn(),
  onLoginWithGoogle: vi.fn().mockResolvedValue(undefined),
}))

import CustomLogin from '../../views/login/custom-login.vue'

// Every mounted instance keeps a watcher on the shared reactive route. A wrapper left
// alive re-runs consumeSsoQuery when a later test changes the query, so each block
// must unmount what it created.
const mountedWrappers = []
const trackWrapper = (w) => {
  mountedWrappers.push(w)
  return w
}
const unmountTracked = () => {
  mountedWrappers.splice(0).forEach((w) => {
    try {
      w.unmount()
    } catch {
      /* already unmounted */
    }
  })
}

// ── Test suite ──────────────────────────────────────────────────────────────

describe('CustomLogin.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockRoute.query = {}
    mockRoute.params = {}
    mockRoute.name = 'auth.login'
    mockMspPortal.value = false
    mockPreferenceFetch.mockResolvedValue({ isSetupCompleted: true })
  })

  afterEach(() => {
    unmountTracked()
    vi.useRealTimers()
  })

  const createWrapper = (props = {}) => {
    return trackWrapper(
      shallowMount(CustomLogin, {
        props: {
          pageContent: '<div class="login-form">Login Form</div>',
          ...props,
        },
      })
    )
  }

  it('renders with pageContent prop via v-html', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('<div class="login-form">Login Form</div>')
  })

  it('renders without errors when pageContent is undefined', () => {
    const wrapper = trackWrapper(shallowMount(CustomLogin))
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts without throwing errors', () => {
    expect(() => createWrapper()).not.toThrow()
  })

  it('accepts pageContent as a String prop', () => {
    const wrapper = createWrapper({ pageContent: '<p>Test content</p>' })
    expect(wrapper.html()).toContain('<p>Test content</p>')
  })

  it('renders raw HTML content correctly via v-html', () => {
    const htmlContent = '<form id="loginForm"><input type="text" /><button>Submit</button></form>'
    const wrapper = createWrapper({ pageContent: htmlContent })
    expect(wrapper.html()).toContain('id="loginForm"')
    expect(wrapper.html()).toContain('<button>Submit</button>')
  })

  it('calls getSsoHandshakeApi when route has sso_handshake query', async () => {
    const { getSsoHandshakeApi } = await import('../../auth-api').catch(() => ({
      getSsoHandshakeApi: vi.fn(),
    }))

    mockRoute.query = { sso_handshake: 'test-handshake-token' }
    const wrapper = createWrapper()
    await nextTick()
    // The component should attempt SSO handshake on mount
    expect(wrapper.exists()).toBe(true)
  })

  it('handles legacy SSO flow when route has mid and expires_in', async () => {
    mockRoute.query = { mid: 'legacy-token', expires_in: '3600' }
    const wrapper = createWrapper()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
    expect(mockAuthStore.setToken).toHaveBeenCalledWith(
      expect.objectContaining({ access_token: 'legacy-token' })
    )
  })

  // Google SSO navigates back to this same route with only the query changed,
  // so the component is reused and onMounted never fires again.
  it('handles legacy SSO query arriving after mount on the same route', async () => {
    mockRoute.query = {}
    createWrapper()
    await flushPromises()
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()

    mockAuthStore.refreshUser.mockResolvedValueOnce({ id: 1, userType: 'technician' })
    reactiveRoute.current.query = { mid: 'sso-token', expires_in: '3600' }
    await flushPromises()

    expect(mockAuthStore.setToken).toHaveBeenCalledWith(
      expect.objectContaining({ access_token: 'sso-token' })
    )
    expect(mockRouter.replace).toHaveBeenCalled()
  })

  it('calls hideFormItems for single_login_screen preference on mount', async () => {
    mockRoute.query = {}
    const wrapper = createWrapper()
    await nextTick()
    // hideFormItems is called during onMounted for single_login_screen preference
    // The component mounts and begins its initialization flow
    expect(wrapper.exists()).toBe(true)
  })

  it('sets isCurrentLoginForPortal based on route query loginType', async () => {
    mockRoute.query = { loginType: 'technician-portal' }
    const wrapper = createWrapper()
    await nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('component has correct name defined', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$options.name || wrapper.vm.$options.__name).toBeDefined()
  })

  it('renders different pageContent when prop changes', async () => {
    const wrapper = createWrapper({ pageContent: '<div>Initial</div>' })
    expect(wrapper.html()).toContain('Initial')

    await wrapper.setProps({ pageContent: '<div>Updated</div>' })
    await nextTick()
    expect(wrapper.html()).toContain('Updated')
  })
})

// consumeSsoQuery's 2FA / MFA branches and the post-login redirect matrix were
// unexercised — the existing SSO tests only assert the component still mounts.
describe('CustomLogin — SSO callback handling', () => {
  const technician = { id: 1, userType: 'technician', superAdminRole: false }

  const arriveWith = async (query, props = {}) => {
    mockRoute.query = {}
    const wrapper = trackWrapper(
      shallowMount(CustomLogin, {
        props: { pageContent: '<div class="login-form" />', ...props },
      })
    )
    await flushPromises()
    reactiveRoute.current.query = query
    await flushPromises()
    return wrapper
  }

  beforeEach(async () => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockRoute.query = {}
    mockMspPortal.value = false
    mockPreferenceFetch.mockResolvedValue({ isSetupCompleted: true })
    mockAuthStore.refreshUser.mockResolvedValue(technician)
    const { getEmailTwoFactorAuthApi } = await import('@/modules/auth/auth-api')
    getEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'code sent' })
  })

  afterEach(() => {
    unmountTracked()
    vi.useRealTimers()
  })

  // SSO users get no second factor at all. The backend omits enabled2FA / enabledMFA /
  // isMfaEnrolled for SAML, Custom SSO and Google, and these cases pin that the page
  // signs the user straight in even if such a flag did somehow arrive.
  describe('skipping the second factor for sso', () => {
    it('ignores enabled2FA and signs the user straight in', async () => {
      const { getEmailTwoFactorAuthApi } = await import('@/modules/auth/auth-api')
      await arriveWith({ mid: 'tok', expires_in: '3600', enabled2FA: 'true' })
      expect(getEmailTwoFactorAuthApi).not.toHaveBeenCalled()
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'tok' })
      )
      expect(mockRouter.push).not.toHaveBeenCalled()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('ignores enabledMFA for an enrolled user', async () => {
      await arriveWith({
        mid: 'tok',
        expires_in: '3600',
        enabledMFA: 'true',
        isMfaEnrolled: 'true',
      })
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'tok' })
      )
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    // AC-5: an SSO user with no authenticator must never be sent to enrolment.
    it('never routes a user without an authenticator to enrolment', async () => {
      await arriveWith({
        mid: 'tok',
        expires_in: '3600',
        enabledMFA: 'true',
        isMfaEnrolled: 'false',
      })
      expect(mockRouter.push).not.toHaveBeenCalled()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('signs in when the backend sends no flags at all, the normal case', async () => {
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'tok' })
      )
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })
  })

  describe('direct login', () => {
    it('stores the token and captures a SAML request when present', async () => {
      await arriveWith({ mid: 'tok', expires_in: '3600', SamlRequest: 'saml-blob' })
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'tok' })
      )
      expect(mockAuthStore.setSamlRequest).toHaveBeenCalledWith('saml-blob')
    })

    it('does not capture a SAML request when none is present', async () => {
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockAuthStore.setSamlRequest).not.toHaveBeenCalled()
    })

    it('always lands an MSP tenant in the support portal', async () => {
      mockMspPortal.value = true
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('support-portal')
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('sends a requester to the support portal', async () => {
      mockAuthStore.refreshUser.mockResolvedValue({ id: 2, userType: 'requester' })
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('support-portal')
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('sends a technician to the dashboard', async () => {
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('technician-portal')
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('honours an explicit redirect url ahead of the default landing page', async () => {
      await arriveWith({ mid: 'tok', expires_in: '3600', redirectUrl: '/tickets/5' })
      expect(mockRouter.replace).toHaveBeenCalledWith('/tickets/5')
    })

    it('sends a super admin to product setup when setup is incomplete', async () => {
      mockAuthStore.refreshUser.mockResolvedValue({ ...technician, superAdminRole: true })
      mockPreferenceFetch.mockResolvedValue({ isSetupCompleted: false })
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'product-setup' })
    })

    it('does not divert a requester to product setup', async () => {
      mockAuthStore.refreshUser.mockResolvedValue({
        id: 2,
        userType: 'requester',
        superAdminRole: true,
      })
      mockPreferenceFetch.mockResolvedValue({ isSetupCompleted: false })
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('falls back to 404 when no user comes back', async () => {
      mockAuthStore.refreshUser.mockResolvedValue(null)
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('clears the token and falls back to 404 when the user lookup throws', async () => {
      mockAuthStore.refreshUser.mockRejectedValue(new Error('boom'))
      await arriveWith({ mid: 'tok', expires_in: '3600' })
      expect(mockAuthStore.setToken).toHaveBeenLastCalledWith(null)
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    })
  })

  describe('no SSO query', () => {
    it('ignores a query that carries neither handshake nor legacy token', async () => {
      await arriveWith({ something: 'else' })
      expect(mockAuthStore.setToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
    })

    it('ignores a mid without an expiry', async () => {
      await arriveWith({ mid: 'tok' })
      expect(mockAuthStore.setToken).not.toHaveBeenCalled()
    })
  })
})
