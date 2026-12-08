import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, meta: {}, name: 'auth.login' }))
const mockLoginApi = vi.hoisted(() => vi.fn())
const mockTwoFactorApi = vi.hoisted(() => vi.fn())
const mockHandshakeApi = vi.hoisted(() => vi.fn())
const mockConsent = vi.hoisted(() => vi.fn())
const mockNotify = vi.hoisted(() => vi.fn())

const mockAuthStore = vi.hoisted(() => ({
  setToken: vi.fn(),
  setTwoFactorAuthToken: vi.fn(),
  setSamlRequest: vi.fn(),
  changeLoginType: vi.fn(),
  refreshUser: vi.fn(),
  logout: vi.fn(),
}))
const mockBranding = vi.hoisted(() => ({ branding: {}, logo: '' }))
const mockSecurity = vi.hoisted(() => ({
  fetch: vi.fn(),
  loginMethod: 'email_and_logon_name',
  lockUserAccountOnFailedLogin: false,
  enabledForgotPassword: true,
  enabledGoogleLogin: false,
  googleWebClientId: 'gid',
}))
const mockSso = vi.hoisted(() => ({ fetch: vi.fn(), ssoConfig: { ssoEnabled: false } }))
const mockPreference = vi.hoisted(() => ({ fetch: vi.fn() }))
const mockLicense = vi.hoisted(() => ({ fetch: vi.fn(), mspPortal: false }))
const mockSupport = vi.hoisted(() => ({ fetch: vi.fn() }))
const mockOrganization = vi.hoisted(() => ({ value: {}, fetch: vi.fn() }))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockNotify }),
}))
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => mockAuthStore }))
vi.mock('@state/branding', () => ({ useBrandingStore: () => mockBranding }))
vi.mock('@state/user-security-config', () => ({ useUserSecurityConfigStore: () => mockSecurity }))
vi.mock('@state/sso-config', () => ({ useSsoConfigStore: () => mockSso }))
vi.mock('@state/preference', () => ({ usePreferenceStore: () => mockPreference }))
vi.mock('@state/license', () => ({ useLicenseStore: () => mockLicense }))
vi.mock('@state/support-portal-config', () => ({
  useSupportPortalConfigStore: () => mockSupport,
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m) => `route:${m}` }),
}))
vi.mock('@state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ organization: mockOrganization }),
}))
vi.mock('@state/auth/api', () => ({ loginApi: (...a) => mockLoginApi(...a) }))
vi.mock('@modules/auth/auth-api', () => ({
  getEmailTwoFactorAuthApi: (...a) => mockTwoFactorApi(...a),
  getSsoHandshakeApi: (...a) => mockHandshakeApi(...a),
}))
vi.mock('@modules/auth/user-consent-guard', () => ({
  isUserConsentRequired: (...a) => mockConsent(...a),
}))
vi.mock('moment', () => ({
  default: () => ({ add: () => ({ unix: () => 4242 }) }),
}))

import SystemLogin from '../../login/system-login.vue'

const stubs = {
  AuthPageShell: { template: '<div><slot /></div>' },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: { template: '<div />' },
  PasswordInput: { template: '<div />' },
  Captcha: { template: '<div />' },
  GoogleSSOButton: { template: '<div class="google-btn" />' },
  FlotoLink: { template: '<a><slot /></a>' },
  MAlert: { template: '<div class="m-alert"><slot /></div>' },
  MDivider: { template: '<hr class="divider" />' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<i />' },
}

const wrappers = []
const mountLogin = async (query = {}) => {
  mockRoute.query = query
  const w = shallowMount(SystemLogin, { global: { stubs } })
  wrappers.push(w)
  await flushPromises()
  return w
}

const submit = async (w, creds = ['u@x.com', 'pw']) => {
  w.vm.username = creds[0]
  w.vm.password = creds[1]
  await w.find('form').trigger('submit')
  await flushPromises()
}

const technician = { id: 1, userType: 'technician' }
const requester = { id: 2, userType: 'requester' }

beforeEach(() => {
  vi.clearAllMocks()
  mockRoute.query = {}
  mockRoute.meta = {}
  mockBranding.branding = { name: 'Acme', loginScreenPreference: 'unified_login_screen' }
  Object.assign(mockSecurity, {
    loginMethod: 'email_and_logon_name',
    lockUserAccountOnFailedLogin: false,
    enabledGoogleLogin: false,
  })
  mockSecurity.fetch.mockResolvedValue({})
  mockSso.fetch.mockResolvedValue({})
  mockSso.ssoConfig = { ssoEnabled: false }
  mockLicense.fetch.mockResolvedValue({})
  mockLicense.mspPortal = false
  mockSupport.fetch.mockResolvedValue({})
  mockPreference.fetch.mockResolvedValue({ isSetupCompleted: true })
  mockOrganization.value = { productSetupDone: true }
  mockOrganization.fetch.mockResolvedValue({ productSetupDone: true })
  mockLoginApi.mockResolvedValue({ access_token: 'tok' })
  mockAuthStore.refreshUser.mockResolvedValue(technician)
  mockConsent.mockResolvedValue(false)
  mockTwoFactorApi.mockResolvedValue({ userMessage: 'sent' })
})

afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
})

describe('SystemLogin - mount behaviour', () => {
  it('jumps straight to redirectUrl and never renders the form', async () => {
    const w = await mountLogin({ redirectUrl: '/tickets' })
    expect(mockRouter.replace).toHaveBeenCalledWith('/tickets')
    expect(w.find('form').exists()).toBe(false)
    expect(mockSecurity.fetch).not.toHaveBeenCalled()
  })

  it('clears any stale 2FA token after loading the public config', async () => {
    await mountLogin()
    expect(mockSupport.fetch).toHaveBeenCalled()
    expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalledWith(null)
  })

  it('still clears the 2FA token when a config fetch fails', async () => {
    mockSso.fetch.mockRejectedValue(new Error('down'))
    await mountLogin()
    expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalledWith(null)
  })
})

describe('SystemLogin - SSO provider visibility', () => {
  const providers = [
    { id: 7, name: 'Okta', ssoProvider: 'okta', loginButtonText: 'Sign in with Okta' },
    { id: 8, name: 'Azure', ssoProvider: 'azure_ad' },
    { id: 9, name: 'Custom', ssoProvider: 'saml', ssoIconUrl: '/i.png' },
  ]

  it('renders a link per provider with Azure relabelled as Microsoft', async () => {
    mockSso.ssoConfig = { ssoEnabled: true, ssoConfigs: providers }
    const w = await mountLogin()
    const links = w.findAll('a.auth-social-item')
    expect(links.map((l) => l.attributes('href'))).toEqual([
      '/api/public/sso/7/authenticate',
      '/api/public/sso/8/authenticate',
      '/api/public/sso/9/authenticate',
    ])
    expect(links[0].text()).toBe('Sign in with Okta')
    expect(links[1].text()).toBe('Sign in with Microsoft')
    expect(links[2].text()).toBe('Custom')
    expect(links[1].find('img').attributes('src')).toBe('/images/ms-symbollockup_mssymbol.png')
    expect(links[2].find('img').attributes('src')).toBe('/i.png')
    expect(w.find('.divider').exists()).toBe(true)
  })

  it('renders no provider links when SSO is on but none are configured', async () => {
    mockSso.ssoConfig = { ssoEnabled: true, ssoConfigs: [] }
    const w = await mountLogin()
    expect(w.findAll('a.auth-social-item')).toHaveLength(0)
  })

  it('shows the Google button and divider only when Google login is enabled', async () => {
    mockSecurity.enabledGoogleLogin = true
    const w = await mountLogin()
    expect(w.find('.google-btn').exists()).toBe(true)
    expect(w.find('.divider').exists()).toBe(true)
  })

  it('shows no social section when neither Google nor SSO is enabled', async () => {
    const w = await mountLogin()
    expect(w.find('.divider').exists()).toBe(false)
    expect(w.find('.google-btn').exists()).toBe(false)
  })

  it('opens the provider authenticate URL in a new window', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const w = await mountLogin()
    w.vm.ssoLoginLink({ id: 5 })
    expect(open).toHaveBeenCalledWith('/api/public/sso/authenticate/5')
    open.mockRestore()
  })
})

describe('SystemLogin - credential submit payload', () => {
  it('omits captcha fields that are empty', async () => {
    const w = await mountLogin()
    await submit(w)
    expect(mockLoginApi).toHaveBeenCalledWith('u@x.com', 'pw', {})
  })

  it('sends only the captcha token when no answer was typed', async () => {
    const w = await mountLogin()
    w.vm.captcha = { token: 't1' }
    await submit(w)
    expect(mockLoginApi).toHaveBeenCalledWith('u@x.com', 'pw', { token: 't1' })
  })

  it('tolerates a non-object captcha model', async () => {
    const w = await mountLogin()
    w.vm.captcha = null
    await submit(w)
    expect(mockLoginApi).toHaveBeenCalledWith('u@x.com', 'pw', {})
  })
})

describe('SystemLogin - post-login interstitials', () => {
  it('notifies and routes to reset-password when the password expired', async () => {
    mockLoginApi.mockResolvedValue({ uarToken: 'u1' })
    const w = await mountLogin()
    await submit(w)
    expect(mockNotify).toHaveBeenCalledWith({
      message: 'password_expired',
      description: 'set_new_password',
    })
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it('stores the encoded login for the requester password change', async () => {
    mockLoginApi.mockResolvedValue({ enabledRequesterPasswordChecking: true, access_token: 'a' })
    const w = await mountLogin()
    await submit(w)
    const stored = JSON.parse(atob(mockAuthStore.setTwoFactorAuthToken.mock.calls.at(-1)[0]))
    expect(stored.access_token).toBe('a')
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.change-password-for-requester' })
  })

  it('routes to 2FA with the server message and warning; a non-portal redirectFrom implies the technician portal', async () => {
    mockLoginApi.mockResolvedValue({ enabled2FA: true, access_token: 'a' })
    mockTwoFactorApi.mockResolvedValue({ userMessage: 'sent', warningMessage: 'careful' })
    const w = await mountLogin({ redirectFrom: '/tickets' })
    await submit(w)
    expect(mockTwoFactorApi).toHaveBeenCalledWith('a')
    expect(mockRouter.push).toHaveBeenCalledWith({
      name: 'auth.2fa-login',
      query: { portal: false, message: 'sent', redirectFrom: '/tickets', w_message: 'careful' },
    })
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it('omits the warning query when the server sends none', async () => {
    mockLoginApi.mockResolvedValue({ enabled2FA: true, access_token: 'a' })
    const w = await mountLogin()
    await submit(w)
    expect(mockRouter.push.mock.calls[0][0].query).not.toHaveProperty('w_message')
  })

  it('shows the API error and stays on the page when the OTP mail fails', async () => {
    mockLoginApi.mockResolvedValue({ enabled2FA: true, access_token: 'a' })
    mockTwoFactorApi.mockRejectedValue({ response: { data: { error_description: 'mail down' } } })
    const w = await mountLogin()
    await submit(w)
    expect(w.find('.m-alert').text()).toBe('mail down')
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  it.each([
    [true, 'auth.mfa-login'],
    [false, 'auth.mfa-enroll'],
  ])('MFA with isMfaEnrolled=%s goes to %s', async (isMfaEnrolled, name) => {
    mockLoginApi.mockResolvedValue({ enabledMFA: true, isMfaEnrolled })
    const w = await mountLogin()
    await submit(w)
    expect(mockRouter.push.mock.calls[0][0].name).toBe(name)
    expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalled()
  })
})

describe('SystemLogin - landing page after a regular login', () => {
  it('stores the token and portal login type', async () => {
    const w = await mountLogin({ loginType: 'technician-portal' })
    await submit(w)
    expect(mockAuthStore.setToken).toHaveBeenCalledWith({ access_token: 'tok' })
    expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('technician-portal')
  })

  it('sends a tenant admin without product setup to the setup wizard', async () => {
    mockAuthStore.refreshUser.mockResolvedValue({ ...technician, tenantAdmin: true })
    mockOrganization.value = {}
    mockOrganization.fetch.mockResolvedValue({ productSetupDone: false })
    const w = await mountLogin()
    await submit(w)
    expect(mockOrganization.fetch).toHaveBeenCalled()
    expect(mockRouter.replace).toHaveBeenCalledWith('/serviceops-setup')
  })

  it('falls back to the cached organization when its fetch fails', async () => {
    mockAuthStore.refreshUser.mockResolvedValue({ ...technician, tenantAdmin: true })
    mockOrganization.value = {}
    mockOrganization.fetch.mockRejectedValue(new Error('x'))
    const w = await mountLogin({ loginType: 'technician-portal' })
    await submit(w)
    expect(mockRouter.replace).toHaveBeenCalledWith('/serviceops-setup')
  })

  it('logs out a requester who signs in on the technician portal of a non-public route', async () => {
    mockAuthStore.refreshUser.mockResolvedValue(requester)
    mockRoute.meta = {}
    const w = await mountLogin({ loginType: 'technician-portal' })
    await submit(w)
    expect(mockAuthStore.logout).toHaveBeenCalled()
    expect(w.find('.m-alert').text()).toBe('invalid_credentials')
    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  it('shows invalid credentials when the user lookup returns nothing', async () => {
    mockAuthStore.refreshUser.mockResolvedValue(null)
    const w = await mountLogin()
    await submit(w)
    expect(w.find('.m-alert').text()).toBe('invalid_credentials')
  })

  it('shows the lookup error when refreshUser throws', async () => {
    mockAuthStore.refreshUser.mockRejectedValue({
      response: { data: { userMessage: 'profile broken' } },
    })
    const w = await mountLogin()
    await submit(w)
    expect(w.find('.m-alert').text()).toBe('profile broken')
  })

  it('keeps the consent screen ahead of any dashboard redirect', async () => {
    mockConsent.mockResolvedValue(true)
    const w = await mountLogin()
    await submit(w)
    expect(mockRouter.replace).toHaveBeenCalledTimes(1)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.user-consent' })
    expect(mockPreference.fetch).not.toHaveBeenCalled()
  })

  it('forces MSP tenants into the support portal even from the technician tab', async () => {
    mockLicense.mspPortal = true
    const w = await mountLogin({ loginType: 'technician-portal' })
    await submit(w)
    expect(mockAuthStore.changeLoginType).toHaveBeenLastCalledWith('support-portal')
    expect(mockRouter.replace).toHaveBeenCalledWith('route:support-portal')
  })

  it.each([
    [
      'redirectFrom wins and is replaced verbatim',
      { redirectFrom: '/tickets/9' },
      {},
      '/tickets/9',
    ],
    [
      'redirectFrom yields to product setup for an unfinished super admin',
      { redirectFrom: '/tickets/9' },
      { superAdminRole: true, setup: false },
      'route:product-setup',
    ],
    ['support tab lands on the support portal', {}, {}, 'route:support-portal'],
    [
      'technician tab lands on the dashboard',
      { loginType: 'technician-portal' },
      {},
      'route:dashboard',
    ],
    [
      'technician tab with unfinished setup lands on product setup',
      { loginType: 'technician-portal' },
      { superAdminRole: true, setup: false },
      'route:product-setup',
    ],
  ])('%s', async (_n, query, userExtra, target) => {
    mockAuthStore.refreshUser.mockResolvedValue({ ...technician, ...userExtra })
    mockPreference.fetch.mockResolvedValue({ isSetupCompleted: userExtra.setup !== false })
    const w = await mountLogin(query)
    await submit(w)
    expect(mockRouter.replace).toHaveBeenCalledWith(target)
  })

  it('ignores redirectFrom once the user toggled the portal tab', async () => {
    const w = await mountLogin({ redirectFrom: '/tickets/9', loginType: 'technician-portal' })
    w.vm.handleLoginChange(true)
    await submit(w)
    expect(mockRouter.replace).toHaveBeenCalledWith('route:support-portal')
  })

  describe('single_login_screen', () => {
    beforeEach(() => {
      mockBranding.branding = { name: 'A', loginScreenPreference: 'single_login_screen' }
    })

    it.each([
      ['requester', requester, 'route:support-portal'],
      ['technician', technician, 'route:dashboard'],
    ])('routes a %s by user type, not by tab', async (_n, user, target) => {
      mockAuthStore.refreshUser.mockResolvedValue(user)
      const w = await mountLogin({ loginType: 'technician-portal' })
      w.vm.isCurrentLoginForPortal = false
      mockRoute.meta = { public: true }
      await submit(w)
      expect(mockRouter.replace).toHaveBeenCalledWith(target)
    })

    it('sends an unfinished super admin technician to product setup', async () => {
      mockAuthStore.refreshUser.mockResolvedValue({ ...technician, superAdminRole: true })
      mockPreference.fetch.mockResolvedValue({ isSetupCompleted: false })
      const w = await mountLogin()
      await submit(w)
      expect(mockRouter.replace).toHaveBeenCalledWith('route:product-setup')
    })
  })
})

describe('SystemLogin - error messages and captcha', () => {
  const failWith = async (error, config = {}) => {
    Object.assign(mockSecurity, config)
    mockLoginApi.mockRejectedValue(error)
    const w = await mountLogin()
    await submit(w)
    return w
  }

  it('maps Bad credentials to the localized invalid-credentials text', async () => {
    const w = await failWith({
      response: { data: { error_description: 'Bad credentials' } },
    })
    expect(w.find('.m-alert').text()).toBe('invalid_credentials')
  })

  it('shows the raw Bad credentials message when accounts lock on failures', async () => {
    const w = await failWith(
      { response: { data: { error_description: 'Bad credentials' } } },
      { lockUserAccountOnFailedLogin: true }
    )
    expect(w.find('.m-alert').text()).toBe('Bad credentials')
  })

  it('shows the account-locked description for an unauthorized error', async () => {
    const w = await failWith({
      response: { data: { error: 'unauthorized', error_description: 'Account locked' } },
    })
    expect(w.find('.m-alert').text()).toBe('Account locked')
  })

  it('shows the rate-limit message on HTTP 429', async () => {
    const w = await failWith({ response: { status: 429, data: {} } })
    expect(w.find('.m-alert').text()).toBe('too_many_requests_try_after_sometimes')
  })

  it('re-renders the captcha after a failed attempt', async () => {
    const w = await mountLogin()
    const before = w.vm.captchaRenderCount
    mockLoginApi.mockRejectedValue({ response: { data: { userMessage: 'nope' } } })
    await submit(w)
    expect(w.vm.captchaRenderCount).toBe(before + 1)
  })

  it('releases the submit button after a failure so the user can retry', async () => {
    const w = await failWith({ response: { data: { userMessage: 'nope' } } })
    expect(w.vm.inProgress).toBe(false)
    mockLoginApi.mockResolvedValue({ access_token: 'tok' })
    await submit(w)
    expect(mockLoginApi).toHaveBeenCalledTimes(2)
  })
})

describe('SystemLogin - SSO handshake callback', () => {
  const handshake = (extra = {}) => ({
    oauthAccessToken: 'sso',
    tokenExpirationSeconds: 3600,
    ...extra,
  })

  beforeEach(() => {
    mockHandshakeApi.mockResolvedValue(handshake())
  })

  it('exchanges the handshake token, stores the session and lands a technician on the dashboard', async () => {
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockHandshakeApi).toHaveBeenCalledWith('hs')
    expect(mockAuthStore.setToken).toHaveBeenCalledWith({ access_token: 'sso', expires_at: 4242 })
    expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('technician-portal')
    expect(mockRouter.replace).toHaveBeenCalledWith('route:dashboard')
  })

  it('keeps the SAML logout request for single logout', async () => {
    mockHandshakeApi.mockResolvedValue(handshake({ encodedSamlLogoutRequest: 'saml' }))
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockAuthStore.setSamlRequest).toHaveBeenCalledWith('saml')
  })

  it('does not call setToken before OTP when the user needs 2FA', async () => {
    mockHandshakeApi.mockResolvedValue(handshake({ additionalParameters: { enabled2FA: true } }))
    mockTwoFactorApi.mockResolvedValue({ userMessage: 'm', warningMessage: 'w' })
    await mountLogin({ sso_handshake: 'hs', redirectFrom: '/x' })
    expect(mockTwoFactorApi).toHaveBeenCalledWith('sso')
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalledWith({
      name: 'auth.2fa-login',
      query: { portal: false, message: 'm', redirectFrom: '/x', w_message: 'w' },
    })
  })

  it('surfaces the error and reveals the form when sending the OTP fails', async () => {
    mockHandshakeApi.mockResolvedValue(handshake({ additionalParameters: { enabled2FA: true } }))
    mockTwoFactorApi.mockRejectedValue({ response: { data: { error_description: 'otp fail' } } })
    const w = await mountLogin({ sso_handshake: 'hs' })
    expect(w.vm.authError).toBe('otp fail')
    expect(w.find('.m-alert').text()).toBe('otp fail')
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it.each([
    [true, 'auth.mfa-login'],
    [false, 'auth.mfa-enroll'],
  ])('MFA with isMfaEnrolled=%s routes to %s', async (isMfaEnrolled, name) => {
    mockHandshakeApi.mockResolvedValue(
      handshake({ additionalParameters: { enabledMFA: true, isMfaEnrolled } })
    )
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.push.mock.calls[0][0].name).toBe(name)
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
    const stored = JSON.parse(atob(mockAuthStore.setTwoFactorAuthToken.mock.calls[0][0]))
    expect(stored).toMatchObject({ access_token: 'sso', enabledMFA: true, isMfaEnrolled })
  })

  it('routes through the consent screen first', async () => {
    mockConsent.mockResolvedValue(true)
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.user-consent' })
    expect(mockPreference.fetch).not.toHaveBeenCalled()
  })

  it('lands MSP tenants on /support-portal', async () => {
    mockLicense.mspPortal = true
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith('/support-portal')
  })

  it('honours redirectUrl over the default landing', async () => {
    await mountLogin({ sso_handshake: 'hs', redirectUrl: '/deep/link' })
    expect(mockRouter.replace).toHaveBeenCalledWith('/deep/link')
  })

  it.each([
    ['requester', requester, {}, 'route:support-portal'],
    ['technician', technician, {}, 'route:dashboard'],
    [
      'unfinished super admin technician',
      { ...technician, superAdminRole: true },
      { isSetupCompleted: false },
      'route:product-setup',
    ],
  ])('lands a %s correctly', async (_n, user, pref, target) => {
    mockAuthStore.refreshUser.mockResolvedValue(user)
    mockPreference.fetch.mockResolvedValue({ isSetupCompleted: true, ...pref })
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith(target)
  })

  it('sends to 404 when no user can be resolved', async () => {
    mockAuthStore.refreshUser.mockResolvedValue(null)
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('drops the token and returns to login when user lookup throws', async () => {
    mockAuthStore.refreshUser.mockRejectedValue(new Error('x'))
    const w = await mountLogin({ sso_handshake: 'hs' })
    expect(mockAuthStore.setToken).toHaveBeenLastCalledWith(null)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.login' })
    expect(w.find('form').exists()).toBe(true)
  })

  it('drops the token and returns to login when the handshake is rejected', async () => {
    mockHandshakeApi.mockRejectedValue(new Error('expired'))
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockAuthStore.setToken).toHaveBeenCalledWith(null)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.login' })
  })
})

describe('SystemLogin - legacy mid/expires_in SSO callback', () => {
  const base = { mid: 'm1', expires_in: '3600' }

  it('stores the token and the SAML request, then lands a technician on the dashboard', async () => {
    await mountLogin({ ...base, SamlRequest: 'sr' })
    expect(mockAuthStore.setToken).toHaveBeenCalledWith({ access_token: 'm1', expires_at: 4242 })
    expect(mockAuthStore.setSamlRequest).toHaveBeenCalledWith('sr')
    expect(mockRouter.replace).toHaveBeenCalledWith('route:dashboard')
  })

  it('routes to OTP verification without a session when enabled2FA=true', async () => {
    mockTwoFactorApi.mockResolvedValue({ userMessage: 'm' })
    await mountLogin({ ...base, enabled2FA: 'true' })
    expect(mockTwoFactorApi).toHaveBeenCalledWith('m1')
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
    expect(mockRouter.push.mock.calls[0][0].name).toBe('auth.2fa-login')
  })

  it('shows the error when the OTP request fails', async () => {
    mockTwoFactorApi.mockRejectedValue({ response: { data: { error_description: 'bad' } } })
    const w = await mountLogin({ ...base, enabled2FA: 'true' })
    expect(w.vm.authError).toBe('bad')
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  it.each([
    ['true', 'auth.mfa-login'],
    ['false', 'auth.mfa-enroll'],
  ])('enabledMFA with isMfaEnrolled=%s routes to %s', async (isMfaEnrolled, name) => {
    await mountLogin({ ...base, enabledMFA: 'true', isMfaEnrolled })
    expect(mockRouter.push.mock.calls[0][0].name).toBe(name)
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it('goes through consent before landing', async () => {
    mockConsent.mockResolvedValue(true)
    await mountLogin(base)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.user-consent' })
  })

  it('lands MSP tenants in the support portal', async () => {
    mockLicense.mspPortal = true
    await mountLogin(base)
    expect(mockRouter.replace).toHaveBeenCalledWith('route:support-portal')
  })

  it('honours redirectUrl', async () => {
    await mountLogin({ ...base, redirectUrl: '/r' })
    expect(mockRouter.replace).toHaveBeenCalledWith('/r')
  })

  it.each([
    ['requester', requester, {}, 'route:support-portal'],
    [
      'unfinished super admin technician',
      { ...technician, superAdminRole: true },
      { isSetupCompleted: false },
      'route:product-setup',
    ],
  ])('lands a %s correctly', async (_n, user, pref, target) => {
    mockAuthStore.refreshUser.mockResolvedValue(user)
    mockPreference.fetch.mockResolvedValue({ isSetupCompleted: true, ...pref })
    await mountLogin(base)
    expect(mockRouter.replace).toHaveBeenCalledWith(target)
  })

  it('sends to 404 with no user, and clears the token when the lookup throws', async () => {
    mockAuthStore.refreshUser.mockResolvedValueOnce(null)
    await mountLogin(base)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })

    mockRouter.replace.mockClear()
    mockAuthStore.refreshUser.mockRejectedValueOnce(new Error('x'))
    await mountLogin(base)
    expect(mockAuthStore.setToken).toHaveBeenLastCalledWith(null)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })
})
