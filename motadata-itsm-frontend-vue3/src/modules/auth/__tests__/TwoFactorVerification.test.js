import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// Hoisted mocks
const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({
  query: { message: '', w_message: '' },
}))

const mockAuthStore = vi.hoisted(() => ({
  twoFactorAuthToken: null,
  setToken: vi.fn(),
  setTwoFactorAuthToken: vi.fn(),
  setLoginType: vi.fn(),
  refreshUser: vi.fn(),
}))

const mockValidateTwoFactorAuthApi = vi.hoisted(() => vi.fn())
const mockGetEmailTwoFactorAuthApi = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

vi.mock('@modules/auth/auth-api', () => ({
  validateTwoFactorAuthApi: mockValidateTwoFactorAuthApi,
  getEmailTwoFactorAuthApi: mockGetEmailTwoFactorAuthApi,
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div class="password-input"><slot name="prefix" /><input /></div>',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'maxlength'],
    emits: ['update:modelValue'],
  },
}))

import TwoFactorVerification from '../components/TwoFactorVerification.vue'

// Stub global components
const globalStubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['model', 'rules', 'layout'],
  },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'message', 'banner', 'closable'],
  },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type'],
  },
  MIcon: { template: '<i />', props: ['name'] },
}

describe('TwoFactorVerification', () => {
  let wrapper

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    mockAuthStore.twoFactorAuthToken = null
    mockRoute.query = { message: '', w_message: '' }
  })

  afterEach(() => {
    vi.useRealTimers()
    if (wrapper) {
      wrapper.unmount()
    }
  })

  const createWrapper = (props = {}) => {
    wrapper = shallowMount(TwoFactorVerification, {
      props: {
        mfaContext: {},
        mfaMethod: 'email',
        inProgress: false,
        hasSSOConfigured: false,
        ...props,
      },
      global: {
        stubs: globalStubs,
      },
    })
    return wrapper
  }

  it('renders the component', () => {
    createWrapper()
    expect(wrapper.find('.two-factor-verification').exists()).toBe(true)
  })

  it('renders PasswordInput for verification code', () => {
    createWrapper()
    expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
  })

  describe('handleSubmit', () => {
    it('redirects to login if no twoFactorAuthToken', async () => {
      createWrapper()
      mockAuthStore.twoFactorAuthToken = null

      // Set verification code via the component's internal state
      wrapper.vm.formData.verificationCode = '123456'
      await wrapper.vm.handleSubmit()

      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
    })

    it('does nothing if verificationCode is empty', async () => {
      createWrapper()
      wrapper.vm.formData.verificationCode = ''
      await wrapper.vm.handleSubmit()

      expect(mockValidateTwoFactorAuthApi).not.toHaveBeenCalled()
      expect(mockRouter.push).not.toHaveBeenCalled()
    })

    it('calls validateTwoFactorAuthApi with token and code', async () => {
      const tokenData = { access_token: 'test-token' }
      mockAuthStore.twoFactorAuthToken = btoa(JSON.stringify(tokenData))
      mockValidateTwoFactorAuthApi.mockResolvedValue(true)
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1 })

      createWrapper()
      wrapper.vm.formData.verificationCode = '123456'
      await wrapper.vm.handleSubmit()

      expect(mockValidateTwoFactorAuthApi).toHaveBeenCalledWith('test-token', '123456')
    })

    it('stores the validated token bundle, not the challenge, on success', async () => {
      const tokenData = { access_token: 'test-token' }
      mockAuthStore.twoFactorAuthToken = btoa(JSON.stringify(tokenData))
      const bundle = { access_token: 'real-jwt', refresh_token: 'REF', expires_in: 3600 }
      mockValidateTwoFactorAuthApi.mockResolvedValue(bundle)
      mockAuthStore.refreshUser.mockResolvedValue({ id: 1 })

      createWrapper()
      wrapper.vm.formData.verificationCode = '123456'
      await wrapper.vm.handleSubmit()

      expect(mockAuthStore.setToken).toHaveBeenCalledWith(bundle)
      expect(mockAuthStore.setToken).not.toHaveBeenCalledWith(tokenData)
      expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalledWith(null)
    })

    it('redirects to login on 401 error', async () => {
      const tokenData = { access_token: 'test-token' }
      mockAuthStore.twoFactorAuthToken = btoa(JSON.stringify(tokenData))
      mockValidateTwoFactorAuthApi.mockRejectedValue({
        response: { status: 401 },
      })

      createWrapper()
      wrapper.vm.formData.verificationCode = '123456'
      await wrapper.vm.handleSubmit()

      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
    })
  })

  describe('handleResend', () => {
    it('calls getEmailTwoFactorAuthApi and resets timer', async () => {
      const tokenData = { access_token: 'resend-token' }
      mockAuthStore.twoFactorAuthToken = btoa(JSON.stringify(tokenData))
      mockGetEmailTwoFactorAuthApi.mockResolvedValue({
        userMessage: 'Code resent',
      })

      createWrapper()

      // Fast-forward timer to 0 so canResend becomes true
      vi.advanceTimersByTime(30000)

      expect(wrapper.vm.canResend).toBe(true)

      await wrapper.vm.handleResend()

      expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('resend-token', true)
    })

    it('does not resend if canResend is false', async () => {
      createWrapper()
      // Timer just started, canResend should be false
      expect(wrapper.vm.canResend).toBe(false)

      await wrapper.vm.handleResend()
      expect(mockGetEmailTwoFactorAuthApi).not.toHaveBeenCalled()
    })
  })

  describe('handleBackToLogin', () => {
    it('clears token and navigates to login', () => {
      createWrapper()
      wrapper.vm.handleBackToLogin()

      expect(mockAuthStore.setTwoFactorAuthToken).toHaveBeenCalledWith(null)
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
    })
  })

  describe('resend timer', () => {
    it('starts at 30 on mount', () => {
      createWrapper()
      expect(wrapper.vm.resendTimer).toBe(30)
    })

    it('canResend is false when timer > 0', () => {
      createWrapper()
      expect(wrapper.vm.canResend).toBe(false)
    })

    it('counts down to 0', () => {
      createWrapper()
      vi.advanceTimersByTime(15000)
      expect(wrapper.vm.resendTimer).toBe(15)

      vi.advanceTimersByTime(15000)
      expect(wrapper.vm.resendTimer).toBe(0)
    })

    it('canResend becomes true when timer reaches 0', () => {
      createWrapper()
      vi.advanceTimersByTime(30000)
      expect(wrapper.vm.canResend).toBe(true)
    })

    it('clears interval on unmount', () => {
      const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
      createWrapper()
      wrapper.unmount()
      wrapper = null
      expect(clearIntervalSpy).toHaveBeenCalled()
      clearIntervalSpy.mockRestore()
    })
  })
})
