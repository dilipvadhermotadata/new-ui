import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockValidateMultiFactorAuthResetApi = vi.hoisted(() => vi.fn())
const mockGetEmailTwoFactorAuthApi = vi.hoisted(() => vi.fn())
const mockSetTwoFactorAuthToken = vi.hoisted(() => vi.fn())
const mockFetchConfigs = vi.hoisted(() => vi.fn())

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: {
      name: 'ITSM Portal',
      loginScreenPreference: 'combined_login_screen',
      customerPortalTitle: 'CP',
      technicianPortalTitle: 'TP',
      pagesCustomization: [],
    },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({}),
  useSupportPortalConfigMethods: () => ({ fetchConfigs: mockFetchConfigs }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    twoFactorAuthToken: { value: btoa(JSON.stringify({ access_token: 'mock-token' })) },
    branding: { value: {} },
  }),
  useAuthMethods: () => ({
    setToken: vi.fn(),
    changeLoginType: vi.fn(),
    setTwoFactorAuthToken: mockSetTwoFactorAuthToken,
    refreshUser: vi.fn().mockResolvedValue(null),
    logout: vi.fn(),
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@composables/useCurrentModule', () => ({
  useCurrentModule: () => ({}),
}))

vi.mock('@composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((m) => ({ name: m })),
  }),
}))

vi.mock('@src/modules/auth/auth-api', () => ({
  validateMultiFactorAuthResetApi: mockValidateMultiFactorAuthResetApi,
  getEmailTwoFactorAuthApi: mockGetEmailTwoFactorAuthApi,
}))

vi.mock('@src/modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}))

import MultiFactorAuthReset from '../multi-factor-auth-reset.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel'],
  },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'banner'],
  },
  Background: { template: '<div />' },
  PasswordInput: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('multi-factor-auth-reset.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockRoute.query = {}
    mockValidateMultiFactorAuthResetApi.mockResolvedValue({})
    mockGetEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'OTP sent' })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays reset heading', () => {
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    expect(wrapper.text()).toContain('Reset Two-factor Authentication')
  })

  it('displays OTP instructions', () => {
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    expect(wrapper.text()).toContain('We have sent OTP to your email address')
  })

  it('displays verify button and login link', () => {
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    expect(wrapper.text()).toContain('verify')
    expect(wrapper.text()).toContain('login')
  })

  it('calls fetchConfigs on mount', () => {
    shallowMount(MultiFactorAuthReset, mountOptions)
    expect(mockFetchConfigs).toHaveBeenCalled()
  })

  it('enables resend OTP after 30 seconds', async () => {
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    expect(wrapper.vm.enabledResendOtp).toBe(false)
    vi.advanceTimersByTime(30000)
    expect(wrapper.vm.enabledResendOtp).toBe(true)
  })

  it('calls validateMultiFactorAuthResetApi on form submit', async () => {
    vi.useRealTimers()
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    wrapper.vm.password = 'otp-code'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockValidateMultiFactorAuthResetApi).toHaveBeenCalledWith('mock-token', 'otp-code')
  })

  it('redirects to login after successful verification', async () => {
    vi.useRealTimers()
    mockValidateMultiFactorAuthResetApi.mockResolvedValue({})
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    wrapper.vm.password = 'otp-code'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('redirects to login on 401 error', async () => {
    vi.useRealTimers()
    mockValidateMultiFactorAuthResetApi.mockRejectedValue({ response: { status: 401 } })
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    wrapper.vm.password = 'bad-otp'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('does not call API when password is empty', async () => {
    vi.useRealTimers()
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    wrapper.vm.password = ''
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockValidateMultiFactorAuthResetApi).not.toHaveBeenCalled()
  })

  it('calls resend OTP API when clicking resend', async () => {
    vi.useRealTimers()
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    wrapper.vm.enabledResendOtp = true
    await wrapper.vm.handleResendOtp()
    await flushPromises()
    expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('mock-token')
  })

  it('shows resend message after successful resend', async () => {
    vi.useRealTimers()
    const wrapper = shallowMount(MultiFactorAuthReset, mountOptions)
    wrapper.vm.enabledResendOtp = true
    await wrapper.vm.handleResendOtp()
    await flushPromises()
    expect(wrapper.vm.resendMessage).toBe('OTP sent')
  })

  it('sets document title on mount', () => {
    shallowMount(MultiFactorAuthReset, mountOptions)
    expect(document.title).toBe('login')
  })
})
