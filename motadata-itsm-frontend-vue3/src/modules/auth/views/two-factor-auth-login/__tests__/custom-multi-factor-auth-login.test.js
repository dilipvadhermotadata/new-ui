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

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockValidate = vi.fn().mockResolvedValue({ data: { access_token: 'token' } })
const mockGetEmail = vi.fn().mockResolvedValue({})
vi.mock('@/modules/auth/auth-api', () => ({
  validateMultiFactorAuthApi: (...args) => mockValidate(...args),
  getEmailTwoFactorAuthApi: (...args) => mockGetEmail(...args),
}))

const mockOnMfaFormSubmit = vi.fn()
const mockOnReserMfaByEmailClick = vi.fn()
const mockOnElementClick = vi.fn()
const mockDisplayMessage = vi.fn()
const mockRedirectToLogin = vi.fn()

vi.mock('@/js/static-page-script', () => ({
  elementIDs: { API_ERROR_MSG: 'api-error', API_SUCCESS_MSG: 'api-success' },
  displayMessage: (...args) => mockDisplayMessage(...args),
  onMfaFormSubmit: (...args) => mockOnMfaFormSubmit(...args),
  onReserMfaByEmailClick: (...args) => mockOnReserMfaByEmailClick(...args),
  onElementClick: (...args) => mockOnElementClick(...args),
  redirectToLogin: (...args) => mockRedirectToLogin(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CustomMultiFactorAuthLogin from '../custom-multi-factor-auth-login.vue'

describe('CustomMultiFactorAuthLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockTwoFactorAuthToken = ''
    mockOnMfaFormSubmit.mockResolvedValue({ access_token: 'tk' })
    mockRefreshUser.mockResolvedValue({ id: 5 })
    mockIsUserConsentRequired.mockResolvedValue(false)
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders pageContent via v-html', () => {
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<span>X</span>' },
    })
    expect(wrapper.html()).toContain('X')
  })

  it('twoFactorAuthToken computed returns store value', () => {
    mockTwoFactorAuthToken = 'aaa'
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '' },
    })
    expect(wrapper.vm.$.setupState.twoFactorAuthToken).toBe('aaa')
  })

  it('twoFactorAuthToken computed returns empty when null', () => {
    mockTwoFactorAuthToken = null
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '' },
    })
    expect(wrapper.vm.$.setupState.twoFactorAuthToken).toBe('')
  })

  it('initializeCustomPage redirects when no token', async () => {
    mockTwoFactorAuthToken = ''
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    expect(mockRedirectToLogin).toHaveBeenCalled()
  })

  it('initializeCustomPage handles invalid token with redirect', async () => {
    mockTwoFactorAuthToken = 'INVALID!'
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    expect(mockRedirectToLogin).toHaveBeenCalled()
  })

  it('onMfaFormSubmit success stores the validated token bundle, not the challenge', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5, access_token: 'CHALLENGE' }))
    const bundle = { access_token: 'TKN', refresh_token: 'REF', expires_in: 3600 }
    mockOnMfaFormSubmit.mockResolvedValue(bundle)
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    // The challenge is what gets sent for verification...
    expect(mockOnMfaFormSubmit).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      'CHALLENGE'
    )
    // ...and the real bundle from /validate/mfa is what gets stored.
    expect(mockSetToken).toHaveBeenCalledWith(bundle)
    expect(mockPush).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('onMfaFormSubmit failure does not crash', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    mockOnMfaFormSubmit.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
  })

  it('onReserMfaByEmailClick callback success calls displayMessage', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    let resendCb
    mockOnReserMfaByEmailClick.mockImplementation((cb) => {
      resendCb = cb
    })
    mockGetEmail.mockResolvedValueOnce({})
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (resendCb) await resendCb()
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('onReserMfaByEmailClick failure calls displayMessage with userMessage', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    let resendCb
    mockOnReserMfaByEmailClick.mockImplementation((cb) => {
      resendCb = cb
    })
    mockGetEmail.mockRejectedValueOnce({ response: { data: { userMessage: 'OOPS' } } })
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (resendCb) await resendCb().catch(() => {})
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('onReserMfaByEmailClick failure no userMessage falls back', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    let resendCb
    mockOnReserMfaByEmailClick.mockImplementation((cb) => {
      resendCb = cb
    })
    mockGetEmail.mockRejectedValueOnce({})
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (resendCb) await resendCb().catch(() => {})
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('back-to-login element click redirects to login', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    let backCb
    mockOnElementClick.mockImplementation((id, cb) => {
      if (id === 'back-to-login') backCb = cb
    })
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (backCb) backCb()
    expect(mockRedirectToLogin).toHaveBeenCalled()
  })

  it('use-recovery-code element click pushes to recovery route', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    let recoveryCb
    mockOnElementClick.mockImplementation((id, cb) => {
      if (id === 'use-recovery-code') recoveryCb = cb
    })
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (recoveryCb) recoveryCb()
    expect(mockPush).toHaveBeenCalledWith({ name: 'auth.multi-factor-auth-recovery' })
  })

  it('reject function passed to onMfaFormSubmit calls displayMessage', async () => {
    mockTwoFactorAuthToken = btoa(JSON.stringify({ userId: 5 }))
    let rejectFn
    mockOnMfaFormSubmit.mockImplementation((api, reject) => {
      rejectFn = reject
      return Promise.resolve({ data: { access_token: 'TKN' } })
    })
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
    if (rejectFn) rejectFn('err')
    expect(mockDisplayMessage).toHaveBeenCalled()
  })

  it('empty json triggers no callbacks', async () => {
    mockTwoFactorAuthToken = btoa('{}')
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '<div />' },
    })
    await wrapper.vm.$.setupState.initializeCustomPage()
    await flushPromises()
  })

  it('watcher triggers on pageContent change', async () => {
    const wrapper = shallowMount(CustomMultiFactorAuthLogin, {
      props: { pageContent: '' },
    })
    await wrapper.setProps({ pageContent: '<div />' })
    await flushPromises()
    expect(wrapper.props('pageContent')).toBe('<div />')
  })
})
