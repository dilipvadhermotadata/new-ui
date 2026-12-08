import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@/state/user-security-config/helpers', () => ({
  useUserSecurityConfigMethods: () => ({ fetchUserSecurityConfigs: vi.fn() }),
}))
vi.mock('../utils', () => ({
  getValidationRulesForSessionIdleTimeOutUnit: vi.fn((unit) => ({ idleUnit: unit })),
  getValidationRulesForSessionTimeOutUnit: vi.fn((unit) => ({ timeoutUnit: unit })),
}))

const mockGetUserSecurityApi = vi.fn().mockResolvedValue({ mfaEnabled: false })
const mockUpdateUserSecurityApi = vi.fn().mockResolvedValue({ mfaEnabled: true })

vi.mock('../../user-security-api', () => ({
  getUserSecurityApi: (...a) => mockGetUserSecurityApi(...a),
  updateUserSecurityApi: (...a) => mockUpdateUserSecurityApi(...a),
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { template: '<div />', name: 'ProxyServerPicker' },
}))

import UserSecurity from '../user-security.vue'

function mount() {
  return shallowMount(UserSecurity)
}

describe('UserSecurity component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getUserSecurityApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetUserSecurityApi).toHaveBeenCalled()
  })

  it('sets loading to false after API resolves', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('populates formData from API response', async () => {
    mockGetUserSecurityApi.mockResolvedValueOnce({ mfaEnabled: true, loginMethod: 'email_only' })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.mfaEnabled).toBe(true)
    expect(wrapper.vm.formData.loginMethod).toBe('email_only')
  })

  it('handleResetUsers clears excludedUsersFrom2fa', async () => {
    const wrapper = mount()
    wrapper.vm.formData.excludedUsersFrom2fa = [1, 2, 3]
    wrapper.vm.handleResetUsers()
    expect(wrapper.vm.formData.excludedUsersFrom2fa).toEqual([])
  })

  it('handleSubmit calls updateUserSecurityApi', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.handleSubmit()
    expect(mockUpdateUserSecurityApi).toHaveBeenCalled()
  })

  it('handleSubmit sets processing back to false after completion', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('idle and timeout fields each get rules for their own unit, both required and non-zero', () => {
    const wrapper = mount()
    wrapper.vm.formData.sessionIdleTimeOutUnit = 'minutes'
    wrapper.vm.formData.sessionTimeOutUnit = 'days'
    expect(wrapper.vm.sessionIdleRules).toEqual({
      required: true,
      nonzero: true,
      idleUnit: 'minutes',
    })
    expect(wrapper.vm.sessionTimeoutRules).toEqual({
      required: true,
      nonzero: true,
      timeoutUnit: 'days',
    })
  })

  it('processing is true during handleSubmit', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handleSubmit passes formData to API', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.mfaEnabled = true
    wrapper.vm.formData.loginMethod = 'email_only'
    wrapper.vm.handleSubmit()
    expect(mockUpdateUserSecurityApi).toHaveBeenCalledWith(
      expect.objectContaining({ mfaEnabled: true, loginMethod: 'email_only' })
    )
  })

  it('formData is populated after API response', async () => {
    mockGetUserSecurityApi.mockResolvedValueOnce({
      enableCaptcha: true,
      captchaType: 'online',
      sessionTimeOut: 30,
    })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.enableCaptcha).toBe(true)
    expect(wrapper.vm.formData.captchaType).toBe('online')
    expect(wrapper.vm.formData.sessionTimeOut).toBe(30)
  })

  it('loading is true initially', () => {
    const wrapper = mount()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing is false initially', () => {
    const wrapper = mount()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('authentication type options include email, authenticator app and sms', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.enabled2fa = true
    await wrapper.vm.$nextTick()
    const groups = wrapper.findAllComponents({ name: 'MRadioGroup' })
    const optionsOf = (g) => g.props('options') || g.vm.$attrs.options || []
    const authTypeGroup = groups.find((g) => optionsOf(g).some((o) => o.value === 'two_factor'))
    expect(authTypeGroup).toBeTruthy()
    expect(optionsOf(authTypeGroup).map((o) => o.value)).toEqual([
      'two_factor',
      'multi_factor',
      'sms',
    ])
  })

  it('shows the SSO warning only while 2FA is enabled', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.find('#two-factor-sso-warning').exists()).toBe(false)
    wrapper.vm.formData.enabled2fa = true
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#two-factor-sso-warning').exists()).toBe(true)
  })

  it('handleSubmit assigns API response back to formData', async () => {
    mockUpdateUserSecurityApi.mockResolvedValueOnce({ mfaEnabled: true, newField: 'value' })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.newField).toBe('value')
  })

  describe('fully enabled form', () => {
    const slotStubs = {
      FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
    }
    const ALL_ON = {
      enabled2fa: true,
      twoFactorApplicationScope: 'only_technicians',
      excludedUsersFrom2fa: [1],
      lockUserAccount: true,
      enabledGoogleLogin: true,
      enableCaptcha: true,
      captchaType: 'online',
    }
    const item = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
    async function mountOn(data = {}) {
      mockGetUserSecurityApi.mockResolvedValueOnce({ ...ALL_ON, ...data })
      const wrapper = shallowMount(UserSecurity, { global: { stubs: slotStubs } })
      await new Promise((r) => setTimeout(r, 0))
      return wrapper
    }

    it('every switch writes its field', async () => {
      const wrapper = await mountOn()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches).toHaveLength(6)
      switches.forEach((sw) => sw.vm.$emit('change', false))
      expect(wrapper.vm.formData).toMatchObject({
        enabled2fa: false,
        lockUserAccount: false,
        disabledConcurrentLoggedIn: false,
        enabledGoogleLogin: false,
        enableCaptcha: false,
        enabledForgotPassword: false,
      })
    })

    it('radio groups, pickers and inputs bind their fields', async () => {
      const wrapper = await mountOn()
      const state = wrapper.vm.formData
      const radios = wrapper.findAllComponents({ name: 'MRadioGroup' })
      radios[0].vm.$emit('update:modelValue', 'sms')
      expect(state.twoFactorAuthenticationType).toBe('sms')
      radios[1].vm.$emit('update:modelValue', 'only_requesters')
      expect(state.twoFactorApplicationScope).toBe('only_requesters')
      radios[2].vm.$emit('update:modelValue', 'both')
      expect(state.loginMethod).toBe('both')
      item(wrapper, 'login-method').vm.$emit('update:modelValue', 'email_only')
      expect(state.loginMethod).toBe('email_only')
      wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 4)
      expect(state.loginAttempts).toBe(4)
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('label') === 'failed_login_attempts')
        .vm.$emit('update:modelValue', 5)
      expect(state.loginAttempts).toBe(5)
      item(wrapper, 'google-web-client-id').vm.$emit('update:modelValue', 'gid')
      item(wrapper, 'site-input').vm.$emit('update:modelValue', 'site-key')
      item(wrapper, 'secret-input').vm.$emit('update:modelValue', 'sec')
      expect(state).toMatchObject({ googleWebClientId: 'gid', site: 'site-key', secret: 'sec' })
      wrapper.findComponent({ name: 'ProxyServerPicker' }).vm.$emit('update:modelValue', 9)
      expect(state.proxyConfigId).toBe(9)
      wrapper
        .findComponent({ name: 'MCheckboxGroup' })
        .vm.$emit('update:modelValue', ['sign_in_form'])
      expect(state.captchaEnableModules).toEqual(['sign_in_form'])
      radios[radios.length - 1].vm.$emit('update:modelValue', 'offline')
      expect(state.captchaType).toBe('offline')
    })

    it('changing the 2fa scope clears the excluded users', async () => {
      const wrapper = await mountOn()
      expect(wrapper.vm.formData.excludedUsersFrom2fa).toEqual([1])
      wrapper.findAllComponents({ name: 'MRadioGroup' })[1].vm.$emit('change')
      expect(wrapper.vm.formData.excludedUsersFrom2fa).toEqual([])
    })

    it('session idle and timeout pickers write value and unit', async () => {
      const wrapper = await mountOn()
      const [idle, timeout] = wrapper.findAllComponents({ name: 'FlotoEstimatedTimePicker' })
      idle.vm.$emit('update:modelValue', 10)
      idle.vm.$emit('update:time-unit', 'minutes')
      timeout.vm.$emit('update:modelValue', 2)
      timeout.vm.$emit('update:time-unit', 'hours')
      expect(wrapper.vm.formData).toMatchObject({
        sessionIdleTimeOut: 10,
        sessionIdleTimeOutUnit: 'minutes',
        sessionTimeOut: 2,
        sessionTimeOutUnit: 'hours',
      })
      item(wrapper, 'session-idle-time').vm.$emit('update:modelValue', 11)
      item(wrapper, 'session-timeout').vm.$emit('update:modelValue', 3)
      expect(wrapper.vm.formData.sessionIdleTimeOut).toBe(11)
      expect(wrapper.vm.formData.sessionTimeOut).toBe(3)
    })

    it('hides dependent fields while the master switches are off', async () => {
      const wrapper = await mountOn({
        enabled2fa: false,
        lockUserAccount: false,
        enabledGoogleLogin: false,
        enableCaptcha: false,
      })
      expect(item(wrapper, 'exclude-users-from-2fa')).toBeUndefined()
      expect(item(wrapper, 'google-web-client-id')).toBeUndefined()
      expect(item(wrapper, 'site-input')).toBeUndefined()
      expect(wrapper.findComponent({ name: 'MInputNumber' }).exists()).toBe(false)
    })

    it('always shows the session idle and timeout fields, with no session switch', async () => {
      const wrapper = await mountOn({
        enabled2fa: false,
        lockUserAccount: false,
        enabledGoogleLogin: false,
        enableCaptcha: false,
      })
      expect(item(wrapper, 'enable-timeout')).toBeUndefined()
      expect(item(wrapper, 'session-idle-time')).toBeDefined()
      expect(item(wrapper, 'session-timeout')).toBeDefined()
    })

    it('offline captcha hides the online-only credentials', async () => {
      const wrapper = await mountOn({ captchaType: 'offline' })
      expect(item(wrapper, 'site-input')).toBeUndefined()
      expect(item(wrapper, 'captcha-type')).toBeDefined()
    })

    it('submit saves a copy of the form and re-reads the saved state', async () => {
      const wrapper = await mountOn()
      mockUpdateUserSecurityApi.mockResolvedValueOnce({ loginMethod: 'both' })
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.vm.processing).toBe(true)
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpdateUserSecurityApi.mock.calls[0][0]).toMatchObject({ enabled2fa: true })
      expect(wrapper.vm.formData.loginMethod).toBe('both')
      expect(wrapper.vm.processing).toBe(false)
      expect(wrapper.find('#update-btn').exists()).toBe(true)
      expect(wrapper.find('#cancel-btn').exists()).toBe(true)
    })
  })
})
