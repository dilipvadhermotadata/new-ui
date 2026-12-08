import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockFetchUserSecurityConfigs = vi.fn()
const mockGerateCaptchaApi = vi.fn()
const mockLoad = vi.fn()

vi.mock('@state/user-security-config/helpers', () => ({
  useUserSecurityConfigMethods: () => ({
    fetchUserSecurityConfigs: (...args) => mockFetchUserSecurityConfigs(...args),
  }),
}))

vi.mock('../api', () => ({
  gerateCaptchaApi: (...args) => mockGerateCaptchaApi(...args),
}))

vi.mock('recaptcha-v3', () => ({
  load: (...args) => mockLoad(...args),
}))

vi.mock('../utils', () => ({
  isCaptchaEnabled: vi.fn((config, action) => config.captchaEnabled === true),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Captcha from '../captcha.vue'

describe('Captcha', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders nothing when captcha is not enabled', async () => {
    mockFetchUserSecurityConfigs.mockResolvedValue({ captchaEnabled: false })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('calls generateCaptcha when offline captcha enabled', async () => {
    mockFetchUserSecurityConfigs.mockResolvedValue({
      captchaEnabled: true,
      captchaType: 'offline',
    })
    mockGerateCaptchaApi.mockResolvedValue({
      captchaImage: 'base64data',
      token: 'tok123',
    })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      expect(mockGerateCaptchaApi).toHaveBeenCalled()
    })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.offlineCaptcha.token).toBe('tok123')
    })
  })

  it('emits update:modelValue with token on generateCaptcha', async () => {
    mockFetchUserSecurityConfigs.mockResolvedValue({
      captchaEnabled: true,
      captchaType: 'offline',
    })
    mockGerateCaptchaApi.mockResolvedValue({
      captchaImage: 'img',
      token: 'abc',
    })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[emitted.length - 1][0]).toMatchObject({ token: 'abc', captcha: '' })
    })
  })

  it('handleChange emits update:modelValue with captcha text and token', async () => {
    mockFetchUserSecurityConfigs.mockResolvedValue({ captchaEnabled: false })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    const state = wrapper.vm.$.setupState
    state.offlineCaptcha.token = 'tok456'
    state.handleChange('mycode')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toMatchObject({ captcha: 'mycode', token: 'tok456' })
  })

  it('emits is-offline-captcha true when offline captcha generated', async () => {
    mockFetchUserSecurityConfigs.mockResolvedValue({
      captchaEnabled: true,
      captchaType: 'offline',
    })
    mockGerateCaptchaApi.mockResolvedValue({ captchaImage: 'x', token: 't' })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      expect(wrapper.emitted('is-offline-captcha')).toBeTruthy()
      expect(wrapper.emitted('is-offline-captcha')[0]).toEqual([true])
    })
  })

  it('calls load for online captcha and emits token', async () => {
    const mockExecute = vi.fn().mockResolvedValue('captcha_token')
    const mockRecaptchaInstance = {
      showBadge: vi.fn(),
      hideBadge: vi.fn(),
      execute: mockExecute,
    }
    mockLoad.mockResolvedValue(mockRecaptchaInstance)
    mockFetchUserSecurityConfigs.mockResolvedValue({
      captchaEnabled: true,
      captchaType: 'online',
      site: 'site-key',
    })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      expect(mockLoad).toHaveBeenCalledWith('site-key', expect.any(Object))
    })
    await vi.waitFor(() => {
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      const lastEmit = emitted[emitted.length - 1][0]
      expect(lastEmit).toMatchObject({ token: 'captcha_token' })
    })
  })

  it('hideBadge called on unmount when recaptcha exists', async () => {
    const mockRecaptchaInstance = {
      showBadge: vi.fn(),
      hideBadge: vi.fn(),
      execute: vi.fn().mockResolvedValue('tok'),
    }
    mockLoad.mockResolvedValue(mockRecaptchaInstance)
    mockFetchUserSecurityConfigs.mockResolvedValue({
      captchaEnabled: true,
      captchaType: 'online',
      site: 'site-key',
    })
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      expect(mockLoad).toHaveBeenCalled()
    })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.recaptcha).toBeTruthy()
    })
    wrapper.unmount()
    expect(mockRecaptchaInstance.hideBadge).toHaveBeenCalled()
  })

  it('sets loading false on API error', async () => {
    mockFetchUserSecurityConfigs.mockRejectedValue(new Error('network error'))
    const wrapper = mount(Captcha, {
      props: { action: 'login', modelValue: {} },
    })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  it('requires the offline input and exposes its validate', async () => {
    const validate = vi.fn()
    mockFetchUserSecurityConfigs.mockResolvedValue({
      captchaEnabled: true,
      captchaType: 'offline',
    })
    mockGerateCaptchaApi.mockResolvedValue({ captchaImage: 'x', token: 't' })
    const wrapper = mount(Captcha, {
      props: { action: 'requestFormCaptcha', modelValue: {} },
      global: {
        stubs: {
          FlotoFormItem: {
            name: 'FlotoFormItem',
            props: ['rules'],
            template: '<div><slot name="before-input" /></div>',
            methods: { validate },
          },
        },
      },
    })
    await vi.waitFor(() => {
      expect(wrapper.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
    })
    const item = wrapper.findComponent({ name: 'FlotoFormItem' })
    expect(item.props('rules')).toBe('required')
    expect(wrapper.find('img').exists()).toBe(true)
    wrapper.vm.validate()
    expect(validate).toHaveBeenCalled()
  })
})
