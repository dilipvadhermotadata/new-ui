import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {} }))
const mockAuthStore = vi.hoisted(() => ({
  setToken: vi.fn(),
  setTwoFactorAuthToken: vi.fn(),
  changeLoginType: vi.fn(),
  refreshUser: vi.fn(),
  logout: vi.fn(),
  setSamlRequest: vi.fn(),
}))
const mockBranding = vi.hoisted(() => ({ value: {} }))
const mockSecurity = vi.hoisted(() => ({
  fetch: vi.fn(),
  lockUserAccountOnFailedLogin: false,
  enabledGoogleLogin: false,
  googleWebClientId: 'gid',
}))
const mockPreference = vi.hoisted(() => ({ fetch: vi.fn() }))
const mockMsp = vi.hoisted(() => ({ value: false }))
const mockNotify = vi.hoisted(() => vi.fn())
const mockConsent = vi.hoisted(() => vi.fn())
const api = vi.hoisted(() => ({
  twoFactor: vi.fn(),
  google: vi.fn(),
  handshake: vi.fn(),
  captcha: vi.fn(),
  isCaptchaEnabled: vi.fn(),
  recaptchaLoad: vi.fn(),
}))
const page = vi.hoisted(() => ({
  onLoginFormSubmit: vi.fn(),
  displayMessage: vi.fn(),
  onForgotPasswordClick: vi.fn(),
  onSupportPortalClick: vi.fn(),
  onTechnicianPortalClick: vi.fn(),
  onLoginWithGoogle: vi.fn(),
  onRefreshButtonClick: vi.fn(),
  createCaptchaImage: vi.fn(),
  hideFormItems: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRouter: () => mockRouter, useRoute: () => mockRoute }))
vi.mock('@/state/auth/authStore', () => ({ useAuthStore: () => mockAuthStore }))
vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({ branding: mockBranding }),
}))
vi.mock('@/state/user-security-config', () => ({ useUserSecurityConfigStore: () => mockSecurity }))
vi.mock('@/state/preference', () => ({ usePreferenceStore: () => mockPreference }))
vi.mock('@/state/license/helpers', () => ({ useLicenseComputed: () => ({ mspPortal: mockMsp }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (m, n, o) => (n ? { name: `${m}.${n}`, ...o } : `route:${m}`),
  }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockNotify }),
}))
vi.mock('@/state/auth/api', () => ({ loginApi: 'LOGIN_API' }))
vi.mock('@/components/captcha/api', () => ({ gerateCaptchaApi: (...a) => api.captcha(...a) }))
vi.mock('@/components/captcha/utils', () => ({
  isCaptchaEnabled: (...a) => api.isCaptchaEnabled(...a),
}))
vi.mock('@/modules/auth/auth-api', () => ({
  getEmailTwoFactorAuthApi: (...a) => api.twoFactor(...a),
  googleSSOLoginApi: (...a) => api.google(...a),
  getSsoHandshakeApi: (...a) => api.handshake(...a),
}))
vi.mock('@/modules/auth/user-consent-guard', () => ({
  isUserConsentRequired: (...a) => mockConsent(...a),
}))
vi.mock('recaptcha-v3', () => ({ load: (...a) => api.recaptchaLoad(...a) }))
vi.mock('moment', () => ({ default: () => ({ add: () => ({ unix: () => 4242 }) }) }))
vi.mock('@/js/static-page-script', () => ({
  elementIDs: {
    SUPPORT_PORTAL_LINK: 'sp',
    TECH_PORTAL_LINK: 'tp',
    CAPTCHA: 'cap',
    REFRESH_BTN: 'ref',
    API_ERROR_MSG: 'err',
  },
  ...page,
}))

import CustomLogin from '../../views/login/custom-login.vue'

const technician = { id: 1, userType: 'technician' }
const requester = { id: 2, userType: 'requester' }
const wrappers = []

const mountLogin = async (query = {}) => {
  mockRoute.query = query
  const w = shallowMount(CustomLogin, { props: { pageContent: '<div />' } })
  wrappers.push(w)
  await flushPromises()
  return w
}

// The submit handler is wired 2s after mount; the form script resolves with the login payload.
const loginReturns = async (query, data) => {
  page.onLoginFormSubmit.mockResolvedValue(data)
  const w = await mountLogin(query)
  await vi.advanceTimersByTimeAsync(2000)
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  mockRoute.query = {}
  mockBranding.value = { loginScreenPreference: 'combined_login_screen' }
  Object.assign(mockSecurity, { lockUserAccountOnFailedLogin: false, enabledGoogleLogin: false })
  mockSecurity.fetch.mockResolvedValue({})
  mockPreference.fetch.mockResolvedValue({ isSetupCompleted: true })
  mockMsp.value = false
  mockConsent.mockResolvedValue(false)
  mockAuthStore.refreshUser.mockResolvedValue(technician)
  api.isCaptchaEnabled.mockReturnValue(false)
  api.twoFactor.mockResolvedValue({ userMessage: 'sent' })
  api.captcha.mockResolvedValue({ captchaImage: 'IMG', token: 'ct' })
  api.recaptchaLoad.mockResolvedValue({
    showBadge: vi.fn(),
    hideBadge: vi.fn(),
    execute: vi.fn().mockResolvedValue('rc-token'),
  })
  for (const k of [
    'onForgotPasswordClick',
    'onSupportPortalClick',
    'onTechnicianPortalClick',
    'onLoginWithGoogle',
    'onRefreshButtonClick',
  ]) {
    page[k].mockReturnValue(new Promise(() => {}))
  }
  page.onLoginFormSubmit.mockReturnValue(new Promise(() => {}))
})

afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  document.body.innerHTML = ''
  delete window.google
  vi.useRealTimers()
})

describe('CustomLogin - mount setup', () => {
  it('hides the portal switch links for single_login_screen', async () => {
    mockBranding.value = { loginScreenPreference: 'single_login_screen' }
    await mountLogin()
    expect(page.hideFormItems).toHaveBeenCalledWith('sp', 'tp')
  })

  it('keeps the portal links for other login screen preferences', async () => {
    await mountLogin()
    expect(page.hideFormItems).not.toHaveBeenCalledWith('sp', 'tp')
  })

  it('hides the captcha widgets when captcha is disabled', async () => {
    await mountLogin()
    expect(page.hideFormItems).toHaveBeenCalledWith(['cap', 'ref'])
    expect(api.captcha).not.toHaveBeenCalled()
  })

  it('renders an image captcha when enabled and is not online', async () => {
    api.isCaptchaEnabled.mockReturnValue(true)
    mockSecurity.fetch.mockResolvedValue({ captchaType: 'offline' })
    await mountLogin()
    expect(page.createCaptchaImage).toHaveBeenCalledWith('data:image/png;base64,IMG')
  })

  it('logs and carries on when the captcha image cannot be generated', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    api.isCaptchaEnabled.mockReturnValue(true)
    mockSecurity.fetch.mockResolvedValue({ captchaType: 'offline' })
    api.captcha.mockRejectedValue(new Error('x'))
    await mountLogin()
    expect(page.createCaptchaImage).not.toHaveBeenCalled()
    err.mockRestore()
  })

  it('loads reCAPTCHA v3 for online captcha, hides the image widgets and passes on the token', async () => {
    api.isCaptchaEnabled.mockReturnValue(true)
    mockSecurity.fetch.mockResolvedValue({ captchaType: 'online', site: 'site-key' })
    const w = await mountLogin()
    expect(api.recaptchaLoad).toHaveBeenCalledWith('site-key', expect.any(Object))
    expect(page.hideFormItems).toHaveBeenCalledWith(['cap', 'ref'])
    expect(w.vm.captcha.token).toBe('rc-token')

    page.onLoginFormSubmit.mockResolvedValue({})
    await vi.advanceTimersByTimeAsync(2000)
    expect(page.onLoginFormSubmit).toHaveBeenCalledWith('LOGIN_API', expect.any(Function), {
      token: 'rc-token',
    })
  })

  it('hides the reCAPTCHA badge on unmount', async () => {
    api.isCaptchaEnabled.mockReturnValue(true)
    mockSecurity.fetch.mockResolvedValue({ captchaType: 'online', site: 'k' })
    const w = await mountLogin()
    const instance = await api.recaptchaLoad.mock.results[0].value
    w.unmount()
    expect(instance.hideBadge).toHaveBeenCalled()
  })

  it('tolerates a failing security config fetch and still wires the submit handler', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockSecurity.fetch.mockRejectedValue(new Error('x'))
    await mountLogin()
    await vi.advanceTimersByTimeAsync(2000)
    expect(page.onLoginFormSubmit).toHaveBeenCalled()
    err.mockRestore()
  })

  it.each([
    ['support-portal', true],
    ['technician-portal', false],
  ])('loginType=%s selects portal=%s', async (loginType, portal) => {
    const w = await mountLogin({ loginType })
    expect(w.vm.isCurrentLoginForPortal).toBe(portal)
  })

  it('wires the forgot-password link to the auth forgot-password route', async () => {
    page.onForgotPasswordClick.mockResolvedValue()
    await mountLogin()
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.forgot-password' })
  })

  it.each([
    ['onSupportPortalClick', true],
    ['onTechnicianPortalClick', false],
  ])('%s switches the portal and marks the form dirty', async (hook, portal) => {
    page[hook].mockResolvedValue()
    const w = await mountLogin({ loginType: portal ? 'technician-portal' : 'support-portal' })
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()
    expect(w.vm.isCurrentLoginForPortal).toBe(portal)
    expect(w.vm.isDirty).toBe(true)
  })
})

describe('CustomLogin - submitted credentials', () => {
  it('passes only populated captcha fields with the login API', async () => {
    const w = await mountLogin()
    w.vm.captcha = { captcha: 'abc', token: null }
    await vi.advanceTimersByTimeAsync(2000)
    expect(page.onLoginFormSubmit).toHaveBeenCalledWith('LOGIN_API', expect.any(Function), {
      captcha: 'abc',
    })
  })

  it('shows the API error and regenerates the captcha when the login is rejected', async () => {
    await mountLogin()
    await vi.advanceTimersByTimeAsync(2000)
    const reject = page.onLoginFormSubmit.mock.calls[0][1]
    api.captcha.mockClear()
    reject({ response: { data: { error: 'unauthorized', error_description: 'Account locked' } } })
    await flushPromises()
    expect(page.displayMessage).toHaveBeenCalledWith('Account locked', 'err')
    expect(api.captcha).toHaveBeenCalled()
  })

  it.each([
    [false, 'invalid_credentials'],
    [true, 'Bad credentials'],
  ])('with account locking=%s Bad credentials displays %s', async (lock, shown) => {
    mockSecurity.lockUserAccountOnFailedLogin = lock
    await mountLogin()
    await vi.advanceTimersByTimeAsync(2000)
    const reject = page.onLoginFormSubmit.mock.calls[0][1]
    reject({ response: { data: { error_description: 'Bad credentials' } } })
    expect(page.displayMessage).toHaveBeenLastCalledWith(shown, 'err')
  })

  it('reports rate limiting on HTTP 429', async () => {
    await mountLogin()
    await vi.advanceTimersByTimeAsync(2000)
    page.onLoginFormSubmit.mock.calls[0][1]({ response: { status: 429, data: {} } })
    expect(page.displayMessage).toHaveBeenLastCalledWith(
      'too_many_requests_try_after_sometimes',
      'err'
    )
  })

  it('records the error when the submit promise rejects', async () => {
    page.onLoginFormSubmit.mockRejectedValue({ response: { data: { userMessage: 'boom' } } })
    const w = await mountLogin()
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()
    expect(w.vm.authError).toBe('boom')
  })
})

describe('CustomLogin - post-login interstitials', () => {
  it('notifies and routes to reset-password when the password expired', async () => {
    await loginReturns({}, { uarToken: 'u1' })
    expect(mockNotify).toHaveBeenCalledWith({
      message: 'password_expired',
      description: 'set_new_password',
    })
    expect(mockRouter.push).toHaveBeenCalledWith({
      name: 'auth.reset-password',
      query: { uarToken: 'u1' },
    })
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it('stores the encoded login for the requester password change', async () => {
    await loginReturns({}, { enabledRequesterPasswordChecking: true, access_token: 'a' })
    const stored = JSON.parse(atob(mockAuthStore.setTwoFactorAuthToken.mock.calls[0][0]))
    expect(stored.access_token).toBe('a')
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.change-password-for-requester' })
  })

  it('sends the OTP and routes to 2FA with message and warning', async () => {
    api.twoFactor.mockResolvedValue({ userMessage: 'm', warningMessage: 'w' })
    await loginReturns({ redirectFrom: '/x' }, { enabled2FA: true, access_token: 'a' })
    expect(api.twoFactor).toHaveBeenCalledWith('a')
    expect(mockRouter.push).toHaveBeenCalledWith({
      name: 'auth.2fa-login',
      query: { portal: true, message: 'm', redirectFrom: '/x', w_message: 'w' },
    })
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it('omits the warning query when there is none', async () => {
    await loginReturns({}, { enabled2FA: true, access_token: 'a' })
    expect(mockRouter.push.mock.calls[0][0].query).not.toHaveProperty('w_message')
  })

  it('keeps the user on the form when the OTP request fails', async () => {
    api.twoFactor.mockRejectedValue({ response: { data: { error_description: 'mail down' } } })
    const w = await loginReturns({}, { enabled2FA: true, access_token: 'a' })
    expect(w.vm.authError).toBe('mail down')
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  it.each([
    [true, 'auth.mfa-login'],
    [false, 'auth.mfa-enroll'],
  ])('MFA with isMfaEnrolled=%s routes to %s', async (isMfaEnrolled, name) => {
    await loginReturns({}, { enabledMFA: true, isMfaEnrolled })
    expect(mockRouter.push.mock.calls[0][0].name).toBe(name)
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })
})

describe('CustomLogin - landing page after a regular login', () => {
  const data = { access_token: 'tok' }

  it('stores the token and records the portal login type', async () => {
    await loginReturns({}, data)
    expect(mockAuthStore.setToken).toHaveBeenCalledWith(data)
    expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('support-portal')
  })

  it('logs a requester out of the technician tab', async () => {
    mockAuthStore.refreshUser.mockResolvedValue(requester)
    const w = await loginReturns({ loginType: 'technician-portal' }, data)
    expect(mockAuthStore.logout).toHaveBeenCalled()
    expect(w.vm.authError).toBe('invalid_credentials')
    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  it('records invalid credentials when no user comes back', async () => {
    mockAuthStore.refreshUser.mockResolvedValue(null)
    const w = await loginReturns({}, data)
    expect(w.vm.authError).toBe('invalid_credentials')
  })

  it('shows the consent screen before any redirect', async () => {
    mockConsent.mockResolvedValue(true)
    await loginReturns({}, data)
    expect(mockRouter.replace).toHaveBeenCalledTimes(1)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.user-consent' })
  })

  it('forces MSP tenants into the support portal', async () => {
    mockMsp.value = true
    await loginReturns({ loginType: 'technician-portal' }, data)
    expect(mockAuthStore.changeLoginType).toHaveBeenLastCalledWith('support-portal')
    expect(mockRouter.replace).toHaveBeenCalledWith('route:support-portal')
  })

  it.each([
    ['redirectFrom is replaced verbatim', { redirectFrom: '/t/1' }, {}, '/t/1'],
    [
      'redirectFrom yields to product setup for an unfinished super admin',
      { redirectFrom: '/t/1' },
      { superAdminRole: true, setup: false },
      { name: 'product-setup' },
    ],
    ['support tab goes to the support portal', {}, {}, 'route:support-portal'],
  ])('%s', async (_n, query, extra, target) => {
    mockAuthStore.refreshUser.mockResolvedValue({ ...technician, ...extra })
    mockPreference.fetch.mockResolvedValue({ isSetupCompleted: extra.setup !== false })
    await loginReturns(query, data)
    expect(mockRouter.replace).toHaveBeenCalledWith(
      typeof target === 'object' ? 'route:product-setup' : target
    )
  })

  it('sends a technician-tab user to the dashboard, or product setup while unfinished', async () => {
    page.onTechnicianPortalClick.mockResolvedValue()
    await loginReturns({ loginType: 'technician-portal' }, data)
    expect(mockRouter.replace).toHaveBeenCalledWith('route:dashboard')

    mockRouter.replace.mockClear()
    mockAuthStore.refreshUser.mockResolvedValue({ ...technician, superAdminRole: true })
    mockPreference.fetch.mockResolvedValue({ isSetupCompleted: false })
    await loginReturns({ loginType: 'technician-portal' }, data)
    expect(mockRouter.replace).toHaveBeenCalledWith('route:product-setup')
  })

  describe('single_login_screen', () => {
    beforeEach(() => {
      mockBranding.value = { loginScreenPreference: 'single_login_screen' }
    })

    it.each([
      ['requester', requester, 'route:support-portal'],
      ['technician', technician, 'route:dashboard'],
    ])('routes a %s by user type', async (_n, user, target) => {
      mockAuthStore.refreshUser.mockResolvedValue(user)
      await loginReturns({}, data)
      expect(mockRouter.replace).toHaveBeenCalledWith(target)
    })

    it('sends an unfinished super admin technician to product setup', async () => {
      mockAuthStore.refreshUser.mockResolvedValue({ ...technician, superAdminRole: true })
      mockPreference.fetch.mockResolvedValue({ isSetupCompleted: false })
      await loginReturns({}, data)
      expect(mockRouter.replace).toHaveBeenCalledWith('route:product-setup')
    })
  })
})

describe('CustomLogin - SSO handshake callback', () => {
  const handshake = (extra = {}) => ({
    oauthAccessToken: 'sso',
    tokenExpirationSeconds: 3600,
    ...extra,
  })

  beforeEach(() => {
    api.handshake.mockResolvedValue(handshake())
  })

  it('stores the session, reloads the user and lands a technician on the dashboard', async () => {
    await mountLogin({ sso_handshake: 'hs' })
    expect(api.handshake).toHaveBeenCalledWith('hs')
    expect(mockAuthStore.setToken).toHaveBeenCalledWith({ access_token: 'sso', expires_at: 4242 })
    expect(mockAuthStore.refreshUser).toHaveBeenCalledWith({ pageReload: true })
    expect(mockAuthStore.changeLoginType).toHaveBeenCalledWith('technician-portal')
    expect(mockRouter.replace).toHaveBeenCalledWith('route:dashboard')
  })

  it('keeps the SAML logout request', async () => {
    api.handshake.mockResolvedValue(handshake({ encodedSamlLogoutRequest: 'saml' }))
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockAuthStore.setSamlRequest).toHaveBeenCalledWith('saml')
  })

  it('routes to OTP verification without a session when 2FA applies', async () => {
    api.handshake.mockResolvedValue(handshake({ additionalParameters: { enabled2FA: true } }))
    api.twoFactor.mockResolvedValue({ userMessage: 'm', warningMessage: 'w' })
    await mountLogin({ sso_handshake: 'hs', redirectFrom: '/x' })
    expect(api.twoFactor).toHaveBeenCalledWith('sso')
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalledWith({
      name: 'auth.2fa-login',
      query: { portal: true, message: 'm', redirectFrom: '/x', w_message: 'w' },
    })
  })

  it('surfaces the error when sending the OTP fails', async () => {
    api.handshake.mockResolvedValue(handshake({ additionalParameters: { enabled2FA: true } }))
    api.twoFactor.mockRejectedValue({ response: { data: { error_description: 'otp fail' } } })
    const w = await mountLogin({ sso_handshake: 'hs' })
    expect(w.vm.authError).toBe('otp fail')
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it.each([
    [true, 'auth.mfa-login'],
    [false, 'auth.mfa-enroll'],
  ])('MFA with isMfaEnrolled=%s routes to %s', async (isMfaEnrolled, name) => {
    api.handshake.mockResolvedValue(
      handshake({ additionalParameters: { enabledMFA: true, isMfaEnrolled } })
    )
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.push.mock.calls[0][0].name).toBe(name)
    expect(mockAuthStore.setToken).not.toHaveBeenCalled()
  })

  it('goes through consent first', async () => {
    mockConsent.mockResolvedValue(true)
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.user-consent' })
    expect(mockPreference.fetch).not.toHaveBeenCalled()
  })

  it('lands MSP tenants in the support portal', async () => {
    mockMsp.value = true
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith('route:support-portal')
  })

  it('honours redirectUrl', async () => {
    await mountLogin({ sso_handshake: 'hs', redirectUrl: '/deep' })
    expect(mockRouter.replace).toHaveBeenCalledWith('/deep')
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
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith(target)
  })

  it('sends to 404 when no user resolves', async () => {
    mockAuthStore.refreshUser.mockResolvedValue(null)
    await mountLogin({ sso_handshake: 'hs' })
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('clears the token and shows the error when the handshake fails', async () => {
    api.handshake.mockRejectedValue({ response: { data: { error_description: 'expired' } } })
    const w = await mountLogin({ sso_handshake: 'hs' })
    expect(mockAuthStore.setToken).toHaveBeenCalledWith(null)
    expect(w.vm.authError).toBe('expired')
  })
})

describe('CustomLogin - legacy mid/expires_in SSO callback', () => {
  const base = { mid: 'm1', expires_in: '3600' }

  it('lands MSP tenants in the support portal', async () => {
    mockMsp.value = true
    await mountLogin(base)
    expect(mockRouter.replace).toHaveBeenCalledWith('route:support-portal')
  })
})

describe('CustomLogin - Google sign-in', () => {
  const setupGoogle = async () => {
    const initialize = vi.fn()
    const renderButton = vi.fn()
    const prompt = vi.fn()
    window.google = { accounts: { id: { initialize, renderButton, prompt } } }
    // The enabledGoogleLogin watcher uses a Vue 2 option-object signature that Vue 3 ignores,
    // so the loader is invoked directly instead of through the watcher.
    const w = await mountLogin()
    w.vm.$.setupState.loadGoogleJs()
    const script = document.body.querySelector('script')
    script.onload()
    await flushPromises()
    return { w, initialize, renderButton, prompt, script }
  }

  it('loads the GSI script and initialises it with the configured client id', async () => {
    const { initialize, renderButton, script } = await setupGoogle()
    expect(script.src).toContain('accounts.google.com/gsi/client')
    expect(initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'gid', callback: expect.any(Function) })
    )
    expect(renderButton).toHaveBeenCalled()
  })

  it('opens the Google prompt from the custom button unless a sign-in is processing', async () => {
    page.onLoginWithGoogle.mockResolvedValue()
    const { w, prompt } = await setupGoogle()
    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()
    expect(prompt).toHaveBeenCalledTimes(1)

    w.vm.processing = true
    w.vm.handleLoginWithGoogle()
    expect(prompt).toHaveBeenCalledTimes(1)
  })

  it('exchanges the credential and re-enters login with the token and 2FA flags', async () => {
    api.google.mockResolvedValue({
      token: 'gt',
      expires_in: 3600,
      additionalParameters: { enabled2FA: true, enabledMFA: false, isMfaEnrolled: false },
    })
    const { initialize, w } = await setupGoogle()
    initialize.mock.calls[0][0].callback({ credential: 'idtoken' })
    expect(w.vm.processing).toBe(true)
    await flushPromises()
    expect(api.google).toHaveBeenCalledWith('idtoken')
    expect(mockRouter.replace).toHaveBeenCalledWith({
      name: 'auth.login',
      query: {
        mid: 'gt',
        expires_in: 3600,
        enabled2FA: true,
        enabledMFA: false,
        isMfaEnrolled: false,
      },
    })
    expect(w.vm.processing).toBe(false)
  })

  it('leaves the user on the page when the Google exchange fails', async () => {
    api.google.mockRejectedValue(new Error('x'))
    const { initialize, w } = await setupGoogle()
    initialize.mock.calls[0][0].callback({ credential: 'idtoken' })
    await flushPromises()
    expect(mockRouter.replace).not.toHaveBeenCalled()
    expect(w.vm.processing).toBe(false)
  })

  it('does not append the script twice once Google is initialised', async () => {
    const { w } = await setupGoogle()
    await w.vm.$.setupState.loadGoogleJs()
    expect(document.body.querySelectorAll('script')).toHaveLength(1)
  })
})
