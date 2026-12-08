import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

const pushMock = vi.fn()
const replaceMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  useRoute: () => ({ query: {} }),
}))

const authState = {
  twoFactorAuthToken: btoa(JSON.stringify({ access_token: 'tok' })),
  setToken: vi.fn(),
  setTwoFactorAuthToken: vi.fn(),
  setLoginType: vi.fn(),
  refreshUser: vi.fn(() => Promise.resolve({ id: 1 })),
}

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => authState,
}))

const validateApi = vi.fn(() => Promise.resolve(true))
const getEmailApi = vi.fn(() => Promise.resolve({ userMessage: 'sent' }))

vi.mock('@modules/auth/auth-api', () => ({
  validateTwoFactorAuthApi: (...a) => validateApi(...a),
  getEmailTwoFactorAuthApi: (...a) => getEmailApi(...a),
}))

vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />' },
}))

import TwoFactorVerification from '../TwoFactorVerification.vue'

describe('TwoFactorVerification', () => {
  beforeEach(() => {
    pushMock.mockClear()
    replaceMock.mockClear()
    validateApi.mockClear()
    getEmailApi.mockClear()
  })

  it('mounts and starts timer', () => {
    const wrapper = shallowMount(TwoFactorVerification)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.vm.$.setupState.resendTimer).toBe(30)
  })

  it('default message fallback is channel-neutral', () => {
    const wrapper = shallowMount(TwoFactorVerification)
    expect(wrapper.vm.$.setupState.message).toBe('A verification code has been sent to you')
  })

  it('resend fallback message is channel-neutral when userMessage is absent', async () => {
    getEmailApi.mockResolvedValueOnce({})
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.resendTimer = 0
    await wrapper.vm.$nextTick()
    await wrapper.vm.$.setupState.handleResend()
    expect(wrapper.vm.$.setupState.message).toBe('A new verification code has been sent to you')
  })

  it('resend uses server userMessage when provided', async () => {
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.resendTimer = 0
    await wrapper.vm.$nextTick()
    await wrapper.vm.$.setupState.handleResend()
    expect(wrapper.vm.$.setupState.message).toBe('sent')
  })

  it('canResend is false when timer > 0', () => {
    const wrapper = shallowMount(TwoFactorVerification)
    expect(wrapper.vm.$.setupState.canResend).toBe(false)
  })

  it('canResend becomes true when timer is 0', async () => {
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.resendTimer = 0
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.canResend).toBe(true)
  })

  it('handleSubmit no code does nothing', async () => {
    const wrapper = shallowMount(TwoFactorVerification)
    await wrapper.vm.$.setupState.handleSubmit()
    expect(validateApi).not.toHaveBeenCalled()
  })

  it('handleSubmit calls api and sets token', async () => {
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.formData.verificationCode = '123456'
    await wrapper.vm.$.setupState.handleSubmit()
    expect(validateApi).toHaveBeenCalled()
    expect(authState.setToken).toHaveBeenCalled()
  })

  it('handleBackToLogin clears token and navigates', () => {
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.handleBackToLogin()
    expect(authState.setTwoFactorAuthToken).toHaveBeenCalledWith(null)
    expect(pushMock).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('handleResend does nothing when canResend false', async () => {
    const wrapper = shallowMount(TwoFactorVerification)
    await wrapper.vm.$.setupState.handleResend()
    expect(getEmailApi).not.toHaveBeenCalled()
  })

  it('handleResend calls api when canResend true', async () => {
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.resendTimer = 0
    await wrapper.vm.$nextTick()
    await wrapper.vm.$.setupState.handleResend()
    expect(getEmailApi).toHaveBeenCalled()
  })

  it('startResendTimer resets to 30 and starts interval', () => {
    const wrapper = shallowMount(TwoFactorVerification)
    wrapper.vm.$.setupState.resendTimer = 5
    wrapper.vm.$.setupState.startResendTimer()
    expect(wrapper.vm.$.setupState.resendTimer).toBe(30)
  })

  it('unmounts cleanly clearing interval', () => {
    const wrapper = shallowMount(TwoFactorVerification)
    expect(() => wrapper.unmount()).not.toThrow()
  })
})
