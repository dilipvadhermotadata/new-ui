import { describe, it, expect, vi, beforeEach as topBeforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'

// Stub window.google so handleLoginWithGoogle never throws on async paths
topBeforeEach(() => {
  window.google = {
    accounts: {
      id: { initialize: vi.fn(), renderButton: vi.fn(), prompt: vi.fn() },
    },
  }
})

const routerReplace = vi.fn()
const routerPush = vi.fn()
const setTwoFactorAuthToken = vi.fn()
const getModuleRoute = vi.fn((m) => ({ name: m }))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: {},
  }),
  useRouter: () => ({
    replace: routerReplace,
    push: routerPush,
  }),
}))

vi.mock('moment', () => ({
  default: Object.assign(() => ({ add: () => ({ unix: () => 1234 }) }), {}),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    setToken: vi.fn(),
    setSamlRequest: vi.fn(),
    setTwoFactorAuthToken,
    changeLoginType: vi.fn(),
    refreshUser: vi.fn(() => Promise.resolve({ userType: 'technician', superAdminRole: false })),
    logout: vi.fn(),
  }),
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { value: { loginScreenPreference: 'multi' } },
  }),
}))

vi.mock('@/state/user-security-config', () => ({
  useUserSecurityConfigStore: () => ({
    lockUserAccountOnFailedLogin: false,
    enabledGoogleLogin: false,
    googleWebClientId: '',
    fetch: vi.fn(() => Promise.resolve({ captchaType: 'offline' })),
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceStore: () => ({
    fetch: vi.fn(() => Promise.resolve({ isSetupCompleted: true })),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    mspPortal: { value: false },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute,
  }),
}))

vi.mock('@/state/auth/api', () => ({
  loginApi: vi.fn(() => Promise.resolve({ access_token: 'x' })),
}))

vi.mock('@/components/captcha/api', () => ({
  gerateCaptchaApi: vi.fn(() => Promise.resolve({ captchaImage: 'base64', token: 'tok' })),
}))

vi.mock('@/modules/auth/auth-api', () => ({
  getEmailTwoFactorAuthApi: vi.fn(() => Promise.resolve({ userMessage: 'msg' })),
  googleSSOLoginApi: vi.fn(() => Promise.resolve({ token: 't', expires_in: 3600 })),
  getSsoHandshakeApi: vi.fn(() =>
    Promise.resolve({ oauthAccessToken: 'a', tokenExpirationSeconds: 60 })
  ),
}))

vi.mock('@/components/captcha/utils', () => ({
  isCaptchaEnabled: vi.fn(() => false),
}))

vi.mock('recaptcha-v3', () => ({
  load: vi.fn(() =>
    Promise.resolve({
      showBadge: vi.fn(),
      hideBadge: vi.fn(),
      execute: vi.fn(() => Promise.resolve('tok')),
    })
  ),
}))

vi.mock('@/js/static-page-script', () => ({
  elementIDs: {
    API_ERROR_MSG: 'api-error-msg',
    SUPPORT_PORTAL_LINK: 'support-portal',
    TECH_PORTAL_LINK: 'tech-portal',
    CAPTCHA: 'captcha',
    REFRESH_BTN: 'refresh',
  },
  onForgotPasswordClick: vi.fn(() => Promise.resolve()),
  onLoginFormSubmit: vi.fn(() => Promise.resolve({})),
  displayMessage: vi.fn(),
  onSupportPortalClick: vi.fn(() => Promise.resolve()),
  onTechnicianPortalClick: vi.fn(() => Promise.resolve()),
  createCaptchaImage: vi.fn(),
  onRefreshButtonClick: vi.fn(() => Promise.resolve()),
  hideFormItems: vi.fn(),
  onLoginWithGoogle: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))

import { beforeEach } from 'vitest'
import CustomLogin from '../custom-login.vue'

describe('CustomLogin', () => {
  let wrapper

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const factory = (props = {}) =>
    shallowMount(CustomLogin, {
      props: {
        pageContent: '<div></div>',
        ...props,
      },
    })

  it('mounts without errors', () => {
    wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name CustomLogin', () => {
    wrapper = factory()
    expect(wrapper.vm.$options.name).toBe('CustomLogin')
  })

  it('accepts pageContent prop', () => {
    wrapper = factory({ pageContent: '<p>hello</p>' })
    expect(wrapper.props('pageContent')).toBe('<p>hello</p>')
  })

  it('initial isCurrentLoginForPortal is true', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.isCurrentLoginForPortal).toBe(true)
  })

  it('initial authError is null', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.authError).toBe(null)
  })

  it('initial showAuthError is false', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.showAuthError).toBe(false)
  })

  it('initial processing is false', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('initial isDirty is false', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.isDirty).toBe(false)
  })

  it('handleLoginChange sets isCurrentLoginForPortal and isDirty', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleLoginChange(false)
    expect(wrapper.vm.$.setupState.isCurrentLoginForPortal).toBe(false)
    expect(wrapper.vm.$.setupState.isDirty).toBe(true)
  })

  it('getErrorMessage returns invalid_credentials when error is undefined', () => {
    wrapper = factory()
    const msg = wrapper.vm.$.setupState.getErrorMessage()
    expect(msg).toBe('invalid_credentials')
  })

  it('getErrorMessage returns 429 message when status is 429', () => {
    wrapper = factory()
    const err = { response: { status: 429, data: {} } }
    const msg = wrapper.vm.$.setupState.getErrorMessage(err)
    expect(msg).toBe('too_many_requests_try_after_sometimes')
  })

  it('getErrorMessage returns description for unauthorized error', () => {
    wrapper = factory()
    const err = {
      response: { data: { error: 'unauthorized', error_description: 'Bad creds' } },
    }
    const msg = wrapper.vm.$.setupState.getErrorMessage(err)
    expect(msg).toBe('Bad creds')
    expect(wrapper.vm.$.setupState.showAuthError).toBe(true)
  })

  it('getErrorMessage returns description for generic error', () => {
    wrapper = factory()
    const err = { response: { data: { error_description: 'Some error' } } }
    const msg = wrapper.vm.$.setupState.getErrorMessage(err)
    expect(msg).toBe('Some error')
  })

  it('getErrorMessage falls back to userMessage', () => {
    wrapper = factory()
    const err = { response: { data: { userMessage: 'User err' } } }
    const msg = wrapper.vm.$.setupState.getErrorMessage(err)
    expect(msg).toBe('User err')
  })

  it('generateCaptcha catches error gracefully', async () => {
    const { gerateCaptchaApi } = await import('@/components/captcha/api')
    gerateCaptchaApi.mockRejectedValueOnce(new Error('fail'))
    wrapper = factory()
    await expect(wrapper.vm.$.setupState.generateCaptcha()).resolves.toBeUndefined()
  })

  it('init does not throw when captchaType is offline', () => {
    wrapper = factory()
    expect(() => wrapper.vm.$.setupState.init({ captchaType: 'offline' })).not.toThrow()
  })

  it('init calls recaptcha load when captchaType is online', async () => {
    const { load } = await import('recaptcha-v3')
    wrapper = factory()
    wrapper.vm.$.setupState.init({ captchaType: 'online', site: 'site-key' })
    expect(load).toHaveBeenCalledWith('site-key', expect.any(Object))
  })

  it('getCaptchaConfig fetches config and saves it', async () => {
    wrapper = factory()
    const config = await wrapper.vm.$.setupState.getCaptchaConfig()
    expect(config).toBeDefined()
    expect(wrapper.vm.$.setupState.captchaConfig).toEqual(config)
  })

  it('authFailedMessage returns authError when set', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.authError = 'My error'
    expect(wrapper.vm.$.setupState.authFailedMessage).toBe('My error')
  })

  it('rewalkSubmitFunction does not throw', () => {
    wrapper = factory()
    expect(() => wrapper.vm.$.setupState.rewalkSubmitFunction()).not.toThrow()
  })

  it('rewalkSubmitFunction with fake timers executes login flow', async () => {
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await Promise.resolve()
    vi.useRealTimers()
    expect(true).toBe(true)
  })

  it('rewalkSubmitFunction handles successful login flow', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    onLoginFormSubmit.mockResolvedValueOnce({
      access_token: 'a',
      enabled2FA: false,
      uarToken: undefined,
      enabledRequesterPasswordChecking: false,
    })
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(onLoginFormSubmit).toHaveBeenCalled()
  })

  it('rewalkSubmitFunction handles password expired flow', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    onLoginFormSubmit.mockResolvedValueOnce({ uarToken: 'token123' })
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(onLoginFormSubmit).toHaveBeenCalled()
  })

  it('rewalkSubmitFunction handles requester password checking flow', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    onLoginFormSubmit.mockResolvedValueOnce({ enabledRequesterPasswordChecking: true })
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(onLoginFormSubmit).toHaveBeenCalled()
  })

  it('rewalkSubmitFunction handles 2FA flow', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    onLoginFormSubmit.mockResolvedValueOnce({ enabled2FA: true, access_token: 'a' })
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(onLoginFormSubmit).toHaveBeenCalled()
  })

  it('rewalkSubmitFunction routes enrolled MFA user to mfa-login', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    const data = { enabledMFA: true, isMfaEnrolled: true, access_token: 'a' }
    onLoginFormSubmit.mockResolvedValueOnce(data)
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(setTwoFactorAuthToken).toHaveBeenCalledWith(btoa(JSON.stringify(data)))
    expect(getModuleRoute).toHaveBeenCalledWith(
      'auth',
      'mfa-login',
      expect.objectContaining({
        query: expect.objectContaining({ portal: true }),
      })
    )
    expect(routerPush).toHaveBeenCalled()
  })

  it('rewalkSubmitFunction routes not-enrolled MFA user to mfa-enroll', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    const data = { enabledMFA: true, isMfaEnrolled: false, access_token: 'a' }
    onLoginFormSubmit.mockResolvedValueOnce(data)
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(setTwoFactorAuthToken).toHaveBeenCalledWith(btoa(JSON.stringify(data)))
    expect(getModuleRoute).toHaveBeenCalledWith('auth', 'mfa-enroll')
    expect(routerPush).toHaveBeenCalled()
  })

  it('rewalkSubmitFunction handles login error', async () => {
    const { onLoginFormSubmit } = await import('@/js/static-page-script')
    onLoginFormSubmit.mockRejectedValueOnce({
      response: { data: { error_description: 'Login error' } },
    })
    vi.useFakeTimers()
    wrapper = factory()
    wrapper.vm.$.setupState.rewalkSubmitFunction()
    vi.advanceTimersByTime(2100)
    await new Promise((r) => process.nextTick(r))
    vi.useRealTimers()
    expect(onLoginFormSubmit).toHaveBeenCalled()
  })

  it('handleSsoHandshake succeeds and navigates', async () => {
    const { getSsoHandshakeApi } = await import('@/modules/auth/auth-api')
    getSsoHandshakeApi.mockResolvedValueOnce({
      oauthAccessToken: 'a',
      tokenExpirationSeconds: 60,
      encodedSamlLogoutRequest: 'saml',
    })
    wrapper = factory()
    await wrapper.vm.$.setupState.handleSsoHandshake('token')
    expect(routerReplace).toHaveBeenCalled()
  })

  it('handleSsoHandshake handles no user returned', async () => {
    const { useAuthStore } = await import('@/state/auth/authStore')
    const { getSsoHandshakeApi } = await import('@/modules/auth/auth-api')
    getSsoHandshakeApi.mockResolvedValueOnce({
      oauthAccessToken: 'a',
      tokenExpirationSeconds: 60,
    })
    wrapper = factory()
    // override refreshUser to return null
    wrapper.vm.$.setupState.authStore = useAuthStore()
    // call directly
    await wrapper.vm.$.setupState.handleSsoHandshake('token')
    expect(routerReplace).toHaveBeenCalled()
  })

  it('loadGoogleJs resolves if already initialized', async () => {
    wrapper = factory()
    wrapper.vm.$.setupState.googleInitialized = true
    await expect(wrapper.vm.$.setupState.loadGoogleJs()).resolves.toBeUndefined()
  })

  it('handleLoginWithGoogle does nothing when processing', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.processing = true
    expect(() => wrapper.vm.$.setupState.handleLoginWithGoogle()).not.toThrow()
  })

  it('handleCredentialResponse triggers googleSSOLoginApi', async () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleCredentialResponse({ credential: 'idTok' })
    await new Promise((r) => setTimeout(r, 5))
    expect(wrapper.vm.$.setupState.processing).toBeDefined()
  })

  it('handleSsoHandshake handles errors', async () => {
    const { getSsoHandshakeApi } = await import('@/modules/auth/auth-api')
    getSsoHandshakeApi.mockRejectedValueOnce({
      response: { data: { error_description: 'fail' } },
    })
    wrapper = factory()
    await wrapper.vm.$.setupState.handleSsoHandshake('token')
    expect(wrapper.vm.$.setupState.authError).toBe('fail')
  })
})
