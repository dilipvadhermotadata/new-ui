import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mutable mock state ──────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: { public: true },
  name: 'auth.login',
  path: '/login',
}))

const mockLoginApi = vi.hoisted(() => vi.fn())
const mockLogoutApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockGetEmailTwoFactorAuthApi = vi.hoisted(() => vi.fn())
const mockGetSsoHandshakeApi = vi.hoisted(() => vi.fn())

const mockAuthStore = vi.hoisted(() => ({
  setToken: vi.fn(),
  setUser: vi.fn(),
  setTwoFactorAuthToken: vi.fn(),
  setSamlRequest: vi.fn(),
  changeLoginType: vi.fn(),
  refreshUser: vi.fn(),
  logout: vi.fn(),
}))

const mockBrandingStore = vi.hoisted(() => ({
  branding: {
    name: 'Test Portal',
    loginScreenPreference: 'unified_login_screen',
    customerPortalTitle: 'Customer Portal',
    technicianPortalTitle: 'Technician Portal',
    pagesCustomization: [],
  },
  logo: '/images/default-logo.png',
  fetch: vi.fn().mockResolvedValue({}),
}))

const mockUserSecurityConfigStore = vi.hoisted(() => ({
  fetch: vi.fn().mockResolvedValue({}),
  loginMethod: 'email_and_logon_name',
  lockUserAccountOnFailedLogin: false,
  enabledForgotPassword: true,
  enabledGoogleLogin: false,
  googleWebClientId: '',
}))

const mockSsoConfigStore = vi.hoisted(() => ({
  fetch: vi.fn().mockResolvedValue({}),
  ssoConfig: { ssoEnabled: false },
}))

const mockPreferenceStore = vi.hoisted(() => ({
  fetch: vi.fn().mockResolvedValue({ isSetupCompleted: true }),
}))

const mockLicenseStore = vi.hoisted(() => ({
  fetch: vi.fn().mockResolvedValue({}),
  mspPortal: false,
}))

const mockSupportPortalConfigStore = vi.hoisted(() => ({
  fetch: vi.fn().mockResolvedValue({}),
  allowRegistration: false,
}))

const mockModulesStore = vi.hoisted(() => ({
  setCurrentModule: vi.fn(),
  getModuleRoute: vi.fn((m) => ({ name: m, path: `/${m}` })),
}))

const mockOrganization = vi.hoisted(() => ({
  value: { productSetupDone: true },
  fetch: vi.fn().mockResolvedValue({ productSetupDone: true }),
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

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => mockBrandingStore,
}))

vi.mock('@state/user-security-config', () => ({
  useUserSecurityConfigStore: () => mockUserSecurityConfigStore,
}))

vi.mock('@state/sso-config', () => ({
  useSsoConfigStore: () => mockSsoConfigStore,
}))

vi.mock('@state/preference', () => ({
  usePreferenceStore: () => mockPreferenceStore,
}))

vi.mock('@state/license', () => ({
  useLicenseStore: () => mockLicenseStore,
}))

vi.mock('@state/support-portal-config', () => ({
  useSupportPortalConfigStore: () => mockSupportPortalConfigStore,
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => mockModulesStore,
}))

vi.mock('@state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ organization: mockOrganization }),
}))

vi.mock('@state/auth/api', () => ({
  loginApi: (...args) => mockLoginApi(...args),
  logoutApi: (...args) => mockLogoutApi(...args),
}))

vi.mock('@modules/auth/auth-api', () => ({
  getEmailTwoFactorAuthApi: (...args) => mockGetEmailTwoFactorAuthApi(...args),
  getSsoHandshakeApi: (...args) => mockGetSsoHandshakeApi(...args),
}))

vi.mock('moment', () => ({
  default: () => ({
    add: () => ({ unix: () => 9999999 }),
  }),
}))

vi.mock('@components/captcha/captcha.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'action'] },
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div><slot name="prefix" /></div>',
    props: [
      'modelValue',
      'placeholder',
      'validationLabel',
      'rules',
      'name',
      'id',
      'enabledEncryption',
    ],
  },
}))

vi.mock('@modules/auth/components/bg.vue', () => ({
  default: { template: '<div />' },
}))

vi.mock('@components/google-sso-button.vue', () => ({
  default: { template: '<div />', props: ['googleWebClientId'] },
}))

// ── Global stubs ────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: [
      'modelValue',
      'rules',
      'validationLabel',
      'placeholder',
      'autoFocus',
      'inputClass',
      'name',
      'id',
    ],
  },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: {
    template: '<div><slot /></div>',
    props: ['size', 'xxl', 'xl', 'lg', 'md', 'sm', 'xs', 'autoSize'],
  },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'block', 'id'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'showIcon', 'banner'],
  },
  MDivider: { template: '<hr /><slot />' },
  Background: { template: '<div />' },
  PasswordInput: {
    template: '<div><slot name="prefix" /></div>',
    props: [
      'modelValue',
      'placeholder',
      'validationLabel',
      'rules',
      'name',
      'id',
      'enabledEncryption',
    ],
  },
  Captcha: { template: '<div />', props: ['modelValue', 'action'] },
  GoogleSSOButton: { template: '<div />', props: ['googleWebClientId'] },
}

// ── Import component AFTER all mocks ────────────────────────────────────────
import SystemLogin from '../../login/system-login.vue'

// ── Helpers ─────────────────────────────────────────────────────────────────
const mountComponent = (options = {}) => {
  return shallowMount(SystemLogin, {
    global: { stubs: globalStubs },
    ...options,
  })
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe('SystemLogin (system-login.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset route
    mockRoute.query = {}
    mockRoute.params = {}
    mockRoute.meta = { public: true }
    mockRoute.name = 'auth.login'

    // Reset store defaults
    mockBrandingStore.branding = {
      name: 'Test Portal',
      loginScreenPreference: 'unified_login_screen',
      customerPortalTitle: 'Customer Portal',
      technicianPortalTitle: 'Technician Portal',
      pagesCustomization: [],
    }
    mockBrandingStore.logo = '/images/default-logo.png'

    mockUserSecurityConfigStore.loginMethod = 'email_and_logon_name'
    mockUserSecurityConfigStore.lockUserAccountOnFailedLogin = false
    mockUserSecurityConfigStore.enabledForgotPassword = true
    mockUserSecurityConfigStore.enabledGoogleLogin = false

    mockSsoConfigStore.ssoConfig = { ssoEnabled: false }
    mockLicenseStore.mspPortal = false
    mockOrganization.value = { productSetupDone: true }

    mockLoginApi.mockResolvedValue({})
    mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
    mockGetEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'OTP sent' })
    mockGetSsoHandshakeApi.mockResolvedValue({
      oauthAccessToken: 'sso-token',
      tokenExpirationSeconds: 3600,
    })
  })

  // ── Rendering ──────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders without errors after loading completes', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('displays branding name for unified login screen', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.text()).toContain('Test Portal')
    })

    it('shows portal toggle buttons for separate_login_screen', async () => {
      mockBrandingStore.branding.loginScreenPreference = 'separate_login_screen'
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.text()).toContain('Customer Portal')
      expect(wrapper.text()).toContain('Technician Portal')
    })

    it('shows error alert when authError is set', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.authError = 'Login failed'
      await nextTick()
      expect(wrapper.find('.m-alert').exists()).toBe(true)
    })

    it('shows forgot password link when enabled', async () => {
      mockUserSecurityConfigStore.enabledForgotPassword = true
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.text()).toContain('forgot_password')
    })
  })

  // ── showLoginForm computed ────────────────────────────────────────────

  describe('showLoginForm computed', () => {
    it('shows login form by default', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.showLoginForm).toBe(true)
    })

    // The credential fields are hidden only when nobody could use them: SSO enforced for
    // every user type with no exclusions configured.
    it.each([
      ['all_users', false, false],
      ['all_users', true, true],
      ['only_requesters', false, true],
      ['only_requesters', true, true],
      ['only_technicians', false, true],
      ['only_technicians', true, true],
    ])(
      'scope %s with exclusions=%s -> showLoginForm %s',
      (ssoApplicationScope, excludeTechnicianEnabled, expected) => {
        mockSsoConfigStore.ssoConfig = {
          ssoEnabled: true,
          enforceSsoLoginOnly: true,
          ssoApplicationScope,
          excludeTechnicianEnabled,
        }
        const wrapper = mountComponent()
        expect(wrapper.vm.showLoginForm).toBe(expected)
      }
    )

    it('hides login form when an un-migrated backend omits the scope', () => {
      mockSsoConfigStore.ssoConfig = {
        ssoEnabled: true,
        enforceSsoLoginOnly: true,
        excludeTechnicianEnabled: false,
      }
      const wrapper = mountComponent()
      expect(wrapper.vm.showLoginForm).toBe(false)
    })

    it('shows login form when SSO is enabled but not enforced', () => {
      mockSsoConfigStore.ssoConfig = {
        ssoEnabled: true,
        enforceSsoLoginOnly: false,
        ssoApplicationScope: 'all_users',
        excludeTechnicianEnabled: false,
      }
      const wrapper = mountComponent()
      expect(wrapper.vm.showLoginForm).toBe(true)
    })

    it('shows login form when SSO is disabled', () => {
      mockSsoConfigStore.ssoConfig = {
        ssoEnabled: false,
        enforceSsoLoginOnly: true,
        ssoApplicationScope: 'all_users',
        excludeTechnicianEnabled: false,
      }
      const wrapper = mountComponent()
      expect(wrapper.vm.showLoginForm).toBe(true)
    })
  })

  // ── Portal type initialization ────────────────────────────────────────

  describe('portal type initialization', () => {
    it('defaults to support portal (isCurrentLoginForPortal=true)', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(true)
    })

    it('sets technician portal from loginType query param', () => {
      mockRoute.query = { loginType: 'technician-portal' }
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(false)
    })

    it('sets support portal from portal=true query param', () => {
      mockRoute.query = { portal: 'true' }
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(true)
    })

    it('sets technician portal from portal=false query param', () => {
      mockRoute.query = { portal: 'false' }
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(false)
    })

    it('infers support portal from redirectFrom containing support-portal', () => {
      mockRoute.query = { redirectFrom: '/support-portal/tickets' }
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(true)
    })

    // /technician/me rejects requesters, so a technician page in redirectFrom must not pick technician mode
    it('keeps support portal when redirectFrom points to a technician page', () => {
      mockRoute.query = { redirectFrom: '/dashboard' }
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(true)
    })
  })

  // ── handleLoginChange ─────────────────────────────────────────────────

  describe('handleLoginChange', () => {
    it('toggles portal type and sets isDirty', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(true)
      wrapper.vm.handleLoginChange(false)
      expect(wrapper.vm.isCurrentLoginForPortal).toBe(false)
      expect(wrapper.vm.isDirty).toBe(true)
    })
  })

  // ── handleLogin ───────────────────────────────────────────────────────

  describe('handleLogin', () => {
    it('returns early if already in progress', async () => {
      const wrapper = mountComponent()
      wrapper.vm.inProgress = true
      await wrapper.vm.handleLogin()
      expect(mockLoginApi).not.toHaveBeenCalled()
    })

    it('calls loginApi with username, password, and captcha params', async () => {
      mockLoginApi.mockResolvedValue({})
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'admin@test.com'
      wrapper.vm.password = 'secret123'
      wrapper.vm.captcha = { token: 'cap-token', captcha: 'cap-val' }
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockLoginApi).toHaveBeenCalledWith('admin@test.com', 'secret123', {
        token: 'cap-token',
        captcha: 'cap-val',
      })
    })

    it('redirects to reset-password on password expired (uarToken)', async () => {
      mockLoginApi.mockResolvedValue({ uarToken: 'reset-token-123' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'user@test.com'
      wrapper.vm.password = 'old-password'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockRouter.push).toHaveBeenCalledWith({
        name: 'auth.reset-password',
        query: { uarToken: 'reset-token-123' },
      })
    })

    it('redirects to change-password-for-requester when requester password checking enabled', async () => {
      mockLoginApi.mockResolvedValue({ enabledRequesterPasswordChecking: true })
      const wrapper = mountComponent()
      wrapper.vm.username = 'req@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalled()
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.change-password-for-requester' })
    })

    it('redirects to 2fa-login when 2FA is enabled', async () => {
      mockLoginApi.mockResolvedValue({ enabled2FA: true, access_token: 'tok-2fa' })
      mockGetEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'OTP sent to email' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'user@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('tok-2fa')
      expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalled()
      expect(mockRouter.push).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'auth.2fa-login' })
      )
    })

    it('sets authError when 2FA API call fails', async () => {
      mockLoginApi.mockResolvedValue({ enabled2FA: true, access_token: 'tok' })
      mockGetEmailTwoFactorAuthApi.mockRejectedValue({
        response: { data: { error: 'unauthorized', error_description: '2FA error' } },
      })
      const wrapper = mountComponent()
      wrapper.vm.username = 'user@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(wrapper.vm.authError).toBeTruthy()
    })

    it('redirects to mfa-login when MFA enabled and enrolled', async () => {
      mockLoginApi.mockResolvedValue({ enabledMFA: true, isMfaEnrolled: true })
      const wrapper = mountComponent()
      wrapper.vm.username = 'user@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockRouter.push).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'auth.mfa-login' })
      )
    })

    it('redirects to mfa-enroll when MFA enabled but not enrolled', async () => {
      mockLoginApi.mockResolvedValue({ enabledMFA: true, isMfaEnrolled: false })
      const wrapper = mountComponent()
      wrapper.vm.username = 'user@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.mfa-enroll' })
    })

    it('fetches /me in support mode on the technician tab and redirects to dashboard', async () => {
      mockLoginApi.mockResolvedValue({ access_token: 'tok-123' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      const wrapper = mountComponent()
      wrapper.vm.isCurrentLoginForPortal = false
      wrapper.vm.username = 'admin'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith({ access_token: 'tok-123' })
      // main.vue switches technicians to technician mode and refetches /technician/me
      expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('support-portal')
      expect(mockAuthStore.changeLoginType).not.toHaveBeenCalledWith('technician-portal')
      expect(mockModulesStore.getModuleRoute).toHaveBeenCalledWith('dashboard')
    })

    it('sends a requester on the technician tab to the support portal without an error', async () => {
      mockBrandingStore.branding.loginScreenPreference = 'separate_login_screen'
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 2, userType: 'requester' })
      const wrapper = mountComponent()
      wrapper.vm.handleLoginChange(false)
      wrapper.vm.username = 'req@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockAuthStore.changeLoginType).not.toHaveBeenCalledWith('technician-portal')
      expect(mockModulesStore.getModuleRoute).toHaveBeenCalledWith('support-portal')
      expect(mockModulesStore.getModuleRoute).not.toHaveBeenCalledWith('dashboard')
      expect(mockLogoutApi).not.toHaveBeenCalled()
      expect(wrapper.vm.authError).toBeNull()
    })

    it('redirects requester to support-portal on single_login_screen', async () => {
      mockBrandingStore.branding.loginScreenPreference = 'single_login_screen'
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'requester' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'req@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockModulesStore.getModuleRoute).toHaveBeenCalledWith('support-portal')
    })

    it('redirects to support-portal for MSP portal', async () => {
      mockLicenseStore.mspPortal = true
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'admin'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('support-portal')
    })

    it('redirects to product-setup for superAdmin when setup not completed', async () => {
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({
        id: 1,
        userType: 'technician',
        superAdminRole: true,
      })
      mockPreferenceStore.fetch.mockResolvedValue({ isSetupCompleted: false })
      const wrapper = mountComponent()
      wrapper.vm.isCurrentLoginForPortal = false
      wrapper.vm.username = 'admin'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockModulesStore.getModuleRoute).toHaveBeenCalledWith('product-setup')
    })

    it('redirects to serviceops-setup when tenant admin and product setup not done', async () => {
      mockOrganization.value = { productSetupDone: false }
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({
        id: 1,
        userType: 'technician',
        tenantAdmin: true,
      })
      const wrapper = mountComponent()
      wrapper.vm.username = 'admin'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith('/serviceops-setup')
    })

    it('sets authError and increments captchaRenderCount on login API failure', async () => {
      mockLoginApi.mockRejectedValue({
        response: {
          status: 401,
          data: { error: 'unauthorized', error_description: 'Bad password' },
        },
      })
      const wrapper = mountComponent()
      const initialCount = wrapper.vm.captchaRenderCount
      wrapper.vm.username = 'user'
      wrapper.vm.password = 'wrong'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(wrapper.vm.authError).toBeTruthy()
      expect(wrapper.vm.captchaRenderCount).toBe(initialCount + 1)
    })

    it('shows too_many_requests message on 429 error', async () => {
      mockLoginApi.mockRejectedValue({ response: { status: 429, data: {} } })
      const wrapper = mountComponent()
      wrapper.vm.username = 'user'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(wrapper.vm.authError).toBe('too_many_requests_try_after_sometimes')
    })

    it('uses redirectFrom query param when present and isDirty is false', async () => {
      mockRoute.query = { redirectFrom: '/tickets/123' }
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'admin'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith('/tickets/123')
    })

    it('logs a requester in through the support portal when redirectFrom is a technician page', async () => {
      mockRoute.query = { redirectFrom: '/request/123' }
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 2, userType: 'requester' })
      const wrapper = mountComponent()
      wrapper.vm.username = 'req@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('support-portal')
      expect(mockAuthStore.changeLoginType).not.toHaveBeenCalledWith('technician-portal')
      expect(mockAuthStore.logout).not.toHaveBeenCalled()
      expect(mockRouter.replace).toHaveBeenCalledWith('/request/123')
    })

    it('ends only the failed session through the support portal when /me fails', async () => {
      mockBrandingStore.branding.loginScreenPreference = 'separate_login_screen'
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      // getUser() resolves with the error, e.g. a 401 from the MSP company rule
      mockAuthStore.refreshUser.mockResolvedValue(
        Object.assign(new Error('Unauthorized'), { response: { status: 401, data: {} } })
      )
      const wrapper = mountComponent()
      wrapper.vm.handleLoginChange(false)
      wrapper.vm.username = 'req@test.com'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      // logout() destroys branding and the other login-page stores, which hides the portal tabs
      expect(mockAuthStore.logout).not.toHaveBeenCalled()
      expect(mockLogoutApi).toHaveBeenCalledTimes(1)
      const switchOrder = mockAuthStore.changeLoginType.mock.invocationCallOrder.at(-1)
      expect(mockAuthStore.changeLoginType).toHaveBeenLastCalledWith('support-portal')
      expect(switchOrder).toBeLessThan(mockLogoutApi.mock.invocationCallOrder[0])
      expect(mockAuthStore.setUser).toHaveBeenCalledWith(null)
      expect(mockAuthStore.setToken).toHaveBeenLastCalledWith(null)
      expect(mockLogoutApi.mock.invocationCallOrder[0]).toBeLessThan(
        mockAuthStore.setToken.mock.invocationCallOrder.at(-1)
      )
      expect(wrapper.vm.authError).toBe('invalid_credentials')
      expect(mockRouter.replace).not.toHaveBeenCalled()
      expect(mockPreferenceStore.fetch).not.toHaveBeenCalled()
    })

    it('skips the preference request when the user is not a super admin', async () => {
      mockLoginApi.mockResolvedValue({ access_token: 'tok' })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      const wrapper = mountComponent()
      wrapper.vm.isCurrentLoginForPortal = false
      wrapper.vm.username = 'tech'
      wrapper.vm.password = 'pass'
      await wrapper.vm.handleLogin()
      await flushPromises()
      expect(mockPreferenceStore.fetch).not.toHaveBeenCalled()
      expect(mockModulesStore.getModuleRoute).toHaveBeenCalledWith('dashboard')
    })
  })

  // ── SSO Handshake ─────────────────────────────────────────────────────

  describe('handleSsoHandshake', () => {
    it('sets token and redirects user on successful handshake', async () => {
      mockRoute.query = { sso_handshake: 'handshake-token-123' }
      mockGetSsoHandshakeApi.mockResolvedValue({
        oauthAccessToken: 'sso-access-token',
        tokenExpirationSeconds: 3600,
      })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockGetSsoHandshakeApi).toHaveBeenCalledWith('handshake-token-123')
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'sso-access-token' })
      )
    })

    it('stores SAML logout request when provided', async () => {
      mockRoute.query = { sso_handshake: 'token' }
      mockGetSsoHandshakeApi.mockResolvedValue({
        oauthAccessToken: 'tok',
        tokenExpirationSeconds: 3600,
        encodedSamlLogoutRequest: 'saml-req-123',
      })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setSamlRequest).toHaveBeenCalledWith('saml-req-123')
    })

    // SSO users get no second factor. The backend omits the flags for SAML, Custom SSO
    // and Google; these pin that the page signs the user in even if one did arrive.
    it('skips the 2FA screen even when the handshake reports 2FA enabled', async () => {
      mockRoute.query = { sso_handshake: 'handshake-token-123' }
      mockGetSsoHandshakeApi.mockResolvedValue({
        oauthAccessToken: 'sso-access-token',
        tokenExpirationSeconds: 3600,
        additionalParameters: { enabled2FA: true },
      })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockGetEmailTwoFactorAuthApi).not.toHaveBeenCalled()
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'sso-access-token' })
      )
      expect(mockRouter.push).not.toHaveBeenCalled()
    })

    // AC-5: an SSO user with no authenticator must never land on the enrolment screen.
    it('never routes an sso user without an authenticator to mfa enrolment', async () => {
      mockRoute.query = { sso_handshake: 'handshake-token-123' }
      mockGetSsoHandshakeApi.mockResolvedValue({
        oauthAccessToken: 'sso-access-token',
        tokenExpirationSeconds: 3600,
        additionalParameters: { enabledMFA: true, isMfaEnrolled: false },
      })
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'sso-access-token' })
      )
      expect(mockRouter.push).not.toHaveBeenCalled()
    })

    it('clears token and redirects to login on handshake failure', async () => {
      mockRoute.query = { sso_handshake: 'bad-token' }
      mockGetSsoHandshakeApi.mockRejectedValue(new Error('Invalid handshake'))
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(null)
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.login' })
    })
  })

  // ── onMounted legacy SSO ──────────────────────────────────────────────

  describe('onMounted - legacy SSO flow', () => {
    it('handles legacy SSO with mid and expires_in query params', async () => {
      mockRoute.query = { mid: 'legacy-token', expires_in: '3600' }
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'legacy-token' })
      )
    })

    it('ignores 2FA and MFA flags carried in the sso query', async () => {
      mockRoute.query = {
        mid: 'legacy-token',
        expires_in: '3600',
        enabled2FA: 'true',
        enabledMFA: 'true',
        isMfaEnrolled: 'false',
      }
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockGetEmailTwoFactorAuthApi).not.toHaveBeenCalled()
      expect(mockAuthStore.setTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'legacy-token' })
      )
      expect(mockRouter.push).not.toHaveBeenCalled()
    })

    it('stores SamlRequest from query on legacy SSO', async () => {
      mockRoute.query = { mid: 'token', expires_in: '3600', SamlRequest: 'saml-data' }
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setSamlRequest).toHaveBeenCalledWith('saml-data')
    })

    it('redirects to 404 when legacy SSO refreshUser returns null', async () => {
      mockRoute.query = { mid: 'token', expires_in: '3600' }
      mockAuthStore.refreshUser.mockResolvedValue(null)
      mountComponent()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to redirectUrl on legacy SSO when provided', async () => {
      mockRoute.query = { mid: 'token', expires_in: '3600', redirectUrl: '/custom-page' }
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith('/custom-page')
    })

    // Google SSO navigates back to this same route with only the query changed,
    // so the component is reused and onMounted never fires again.
    it('handles legacy SSO query arriving after mount on the same route', async () => {
      mockRoute.query = {}
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setToken).not.toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'sso-token' })
      )

      reactiveRoute.current.query = { mid: 'sso-token', expires_in: '3600' }
      await flushPromises()

      expect(mockAuthStore.setToken).toHaveBeenCalledWith(
        expect.objectContaining({ access_token: 'sso-token' })
      )
      expect(mockRouter.replace).toHaveBeenCalled()
    })
  })

  // ── onMounted normal flow ─────────────────────────────────────────────

  describe('onMounted - normal flow', () => {
    it('fetches all config stores on mount', async () => {
      mountComponent()
      await flushPromises()
      expect(mockSupportPortalConfigStore.fetch).toHaveBeenCalled()
      expect(mockUserSecurityConfigStore.fetch).toHaveBeenCalled()
      expect(mockSsoConfigStore.fetch).toHaveBeenCalled()
      expect(mockLicenseStore.fetch).toHaveBeenCalled()
    })

    it('clears twoFactorAuthToken on normal mount', async () => {
      mountComponent()
      await flushPromises()
      expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalledWith(null)
    })

    it('redirects to redirectUrl when present without SSO params', async () => {
      mockRoute.query = { redirectUrl: '/some-page' }
      mountComponent()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith('/some-page')
    })
  })

  // ── emailValidationPlaceholder computed ───────────────────────────────

  describe('emailValidationPlaceholder', () => {
    it('returns email text for email_only login method', () => {
      mockUserSecurityConfigStore.loginMethod = 'email_only'
      const wrapper = mountComponent()
      expect(wrapper.vm.emailValidationPlaceholder).toBe('email')
    })

    it('returns logon_name text for logon_name_only login method', () => {
      mockUserSecurityConfigStore.loginMethod = 'logon_name_only'
      const wrapper = mountComponent()
      expect(wrapper.vm.emailValidationPlaceholder).toBe('logon_name')
    })

    it('returns email_or_logon text for email_and_logon_name login method', () => {
      mockUserSecurityConfigStore.loginMethod = 'email_and_logon_name'
      const wrapper = mountComponent()
      expect(wrapper.vm.emailValidationPlaceholder).toBe('email_or_logon')
    })
  })

  // ── emailValidationRules computed (255-char limit) ─────────────────────

  describe('emailValidationRules', () => {
    it('always includes the subject rule (255-char limit) regardless of login method', () => {
      mockUserSecurityConfigStore.loginMethod = 'email_and_logon_name'
      const wrapper = mountComponent()
      expect(wrapper.vm.emailValidationRules.subject).toBe(true)
    })

    it('includes subject rule in email_only mode alongside required and email', () => {
      mockUserSecurityConfigStore.loginMethod = 'email_only'
      const wrapper = mountComponent()
      expect(wrapper.vm.emailValidationRules).toEqual({
        required: true,
        subject: true,
        email: true,
      })
    })

    it('includes subject rule in logon_name_only mode without email rule', () => {
      mockUserSecurityConfigStore.loginMethod = 'logon_name_only'
      const wrapper = mountComponent()
      expect(wrapper.vm.emailValidationRules).toEqual({
        required: true,
        subject: true,
      })
      expect(wrapper.vm.emailValidationRules.email).toBeUndefined()
    })
  })
})
