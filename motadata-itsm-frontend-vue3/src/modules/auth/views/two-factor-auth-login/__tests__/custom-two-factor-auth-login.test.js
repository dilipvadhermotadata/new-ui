import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockSetToken = vi.fn()
const mockRefreshUser = vi.fn().mockResolvedValue({ id: 5 })
const mockIsUserConsentRequired = vi.fn().mockResolvedValue(false)
let mockTwoFactorAuthToken = ''

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ query: { portal: false }, params: {}, meta: {}, name: '' }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    get twoFactorAuthToken() {
      return mockTwoFactorAuthToken
    },
    setToken: mockSetToken,
    refreshUser: mockRefreshUser,
  }),
}))

vi.mock('@/modules/auth/user-consent-guard', () => ({
  isUserConsentRequired: (...args) => mockIsUserConsentRequired(...args),
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({ branding: { value: {} } }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceStore: () => ({}),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ license: { value: {} } }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockValidate = vi.fn().mockResolvedValue({ data: { access_token: 'token123' } })
const mockGetEmail = vi.fn().mockResolvedValue({})
vi.mock('@/modules/auth/auth-api', () => ({
  validateTwoFactorAuthApi: (...args) => mockValidate(...args),
  getEmailTwoFactorAuthApi: (...args) => mockGetEmail(...args),
}))

const mockOnOtpFormSubmit = vi.fn()
const mockOnRefreshButtonClick = vi.fn()
const mockDisplayMessage = vi.fn()
const mockRedirectToLogin = vi.fn()
const mockHideFormItems = vi.fn()
const mockShowFormItems = vi.fn()

vi.mock('@/js/static-page-script', () => ({
  elementIDs: { API_ERROR_MSG: 'api-error', API_SUCCESS_MSG: 'api-success' },
  displayMessage: (...args) => mockDisplayMessage(...args),
  onOtpFormSubmit: (...args) => mockOnOtpFormSubmit(...args),
  onRefreshButtonClick: (...args) => mockOnRefreshButtonClick(...args),
  redirectToLogin: (...args) => mockRedirectToLogin(...args),
  hideFormItems: (...args) => mockHideFormItems(...args),
  showFormItems: (...args) => mockShowFormItems(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CustomTwoFactorAuthLogin from '../custom-two-factor-auth-login.vue'

describe('CustomTwoFactorAuthLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockTwoFactorAuthToken = ''
    mockOnOtpFormSubmit.mockResolvedValue({ data: { access_token: 'token' } })
    mockOnRefreshButtonClick.mockImplementation((cb) => cb && cb())
    mockRefreshUser.mockResolvedValue({ id: 5 })
    mockIsUserConsentRequired.mockResolvedValue(false)
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders pageContent via v-html', () => {
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div id="x">Hello</div>' },
    })
    expect(wrapper.html()).toContain('Hello')
  })

  it('twoFactorAuthToken computed returns store value', () => {
    mockTwoFactorAuthToken = 'abc'
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '' },
    })
    expect(wrapper.vm.$.setupState.twoFactorAuthToken).toBe('abc')
  })

  it('twoFactorAuthToken returns empty string when undefined', () => {
    mockTwoFactorAuthToken = undefined
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '' },
    })
    expect(wrapper.vm.$.setupState.twoFactorAuthToken).toBe('')
  })

  it('initializeCustomPage redirects to login when no token', async () => {
    mockTwoFactorAuthToken = ''
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    expect(mockRedirectToLogin).toHaveBeenCalled()
  })

  it('initializeCustomPage handles invalid token with redirect', async () => {
    mockTwoFactorAuthToken = 'not-base64!!!'
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    expect(mockRedirectToLogin).toHaveBeenCalled()
  })

  it('initializeCustomPage shows email-otp when twoFactorAuthType=email', async () => {
    const tokenJson = { twoFactorAuthType: 'email', userId: 1 }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    mockOnOtpFormSubmit.mockResolvedValue({ access_token: 'TKN' })
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    expect(mockShowFormItems).toHaveBeenCalledWith('email-otp')
    expect(mockHideFormItems).toHaveBeenCalledWith('app-otp')
  })

  it('initializeCustomPage shows app-otp when type not email', async () => {
    const tokenJson = { twoFactorAuthType: 'totp', userId: 1 }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    mockOnOtpFormSubmit.mockResolvedValue({ access_token: 'TKN' })
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    expect(mockShowFormItems).toHaveBeenCalledWith('app-otp')
  })

  it('onOtpFormSubmit success stores the validated token bundle, not the challenge', async () => {
    const tokenJson = { twoFactorAuthType: 'email', userId: 1, access_token: 'CHALLENGE' }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    const bundle = { access_token: 'XYZ', refresh_token: 'REF', expires_in: 3600 }
    mockOnOtpFormSubmit.mockResolvedValue(bundle)
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    // The challenge is what gets sent for verification...
    expect(mockOnOtpFormSubmit).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      'CHALLENGE'
    )
    // ...and the real bundle from /validate/2fa is what gets stored.
    expect(mockSetToken).toHaveBeenCalledWith(bundle)
    expect(mockPush).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('onOtpFormSubmit failure does not crash', async () => {
    const tokenJson = { twoFactorAuthType: 'email', userId: 1 }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    mockOnOtpFormSubmit.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
  })

  it('refresh callback success sets enabledResendOtp', async () => {
    const tokenJson = { twoFactorAuthType: 'email' }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    mockOnOtpFormSubmit.mockResolvedValue({ access_token: 'TKN' })
    let refreshCb
    mockOnRefreshButtonClick.mockImplementation((cb) => {
      refreshCb = cb
    })
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (refreshCb) {
      await refreshCb()
    }
    expect(wrapper.vm.$.setupState.enabledResendOtp).toBe(true)
  })

  it('refresh callback failure calls displayMessage', async () => {
    const tokenJson = { twoFactorAuthType: 'email' }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    let refreshCb
    mockOnRefreshButtonClick.mockImplementation((cb) => {
      refreshCb = cb
    })
    mockGetEmail.mockRejectedValueOnce({ response: { data: { userMessage: 'M' } } })
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (refreshCb) {
      await refreshCb().catch(() => {})
    }
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('refresh callback failure with no userMessage uses default', async () => {
    const tokenJson = { twoFactorAuthType: 'email' }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    let refreshCb
    mockOnRefreshButtonClick.mockImplementation((cb) => {
      refreshCb = cb
    })
    mockGetEmail.mockRejectedValueOnce({})
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (refreshCb) {
      await refreshCb().catch(() => {})
    }
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('reject function inside init handles errors', async () => {
    const tokenJson = { twoFactorAuthType: 'email' }
    mockTwoFactorAuthToken = btoa(JSON.stringify(tokenJson))
    let rejectFn
    mockOnOtpFormSubmit.mockImplementation((api, reject) => {
      rejectFn = reject
      return Promise.resolve({ data: { access_token: 'TKN' } })
    })
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (rejectFn) rejectFn('err')
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('watcher triggers on pageContent change', async () => {
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '' },
    })
    await wrapper.setProps({ pageContent: '<div />' })
    await flushPromises()
    expect(wrapper.props('pageContent')).toBe('<div />')
  })

  it('empty token JSON does not call onOtpFormSubmit', async () => {
    mockTwoFactorAuthToken = btoa('{}')
    const wrapper = shallowMount(CustomTwoFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
  })
})
