import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockRegister = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockSuccessNotification = vi.hoisted(() => vi.fn())
const mockErrorNotification = vi.hoisted(() => vi.fn())
const mockFetchConfigs = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockGetUserConsentApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockFetchTenantPrefrence = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test', customerPortalTitle: 'Customer Portal', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: mockSuccessNotification,
    errorNotification: mockErrorNotification,
  }),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigMethods: () => ({
    fetchConfigs: mockFetchConfigs,
  }),
}))

vi.mock('@state/support-portal-config', () => ({
  useSupportPortalConfigStore: () => ({
    allowRegistration: true,
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthMethods: () => ({
    register: mockRegister,
  }),
}))

vi.mock('@state/preference', () => ({
  usePreferenceStore: () => ({
    tenantPrefrences: { showPassword: false },
    fetchTenantPreference: mockFetchTenantPrefrence,
  }),
}))

vi.mock('@modules/organization/privacy-setting-api', () => ({
  getUserConsentApi: mockGetUserConsentApi,
}))

vi.mock('@utils/auth', () => ({
  publicToken: () => 'mock-token',
}))

vi.mock('moment', () => {
  const m = () => ({ valueOf: () => 1234567890 })
  m.tz = { guess: () => 'America/New_York' }
  return { default: m }
})

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/captcha/captcha.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'action'] },
}))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}))

import SystemSignup from '../../signup/system-signup.vue'

const globalStubs = {
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'disabled'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'showIcon', 'banner'],
  },
  MCheckbox: { template: '<input type="checkbox" />', props: ['modelValue', 'checked'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to', 'asButton', 'variant'] },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
  Background: { template: '<div />' },
  PasswordInput: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
  Captcha: { template: '<div />', props: ['modelValue', 'action'] },
}

const mountComponent = () => {
  return mount(SystemSignup, {
    global: { stubs: globalStubs },
  })
}

describe('SystemSignup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRegister.mockResolvedValue({})
    mockGetUserConsentApi.mockResolvedValue({})
  })

  it('renders without errors after mount', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('displays signup heading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('signup')
  })

  it('fetches tenant preferences and user consent on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetchTenantPrefrence).toHaveBeenCalled()
    expect(mockGetUserConsentApi).toHaveBeenCalled()
    expect(mockFetchConfigs).toHaveBeenCalled()
  })

  it('calls register on form submit and redirects on success', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.name = 'Test User'
    wrapper.vm.email = 'test@example.com'
    wrapper.vm.password = 'pass123'

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockRegister).toHaveBeenCalled()
    const callArgs = mockRegister.mock.calls[0]
    expect(callArgs[0].name).toBe('Test User')
    expect(callArgs[0].email).toBe('test@example.com')
    expect(mockSuccessNotification).toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows error notification when register fails', async () => {
    mockRegister.mockRejectedValueOnce({
      response: { data: { userMessage: 'Email already exists' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.name = 'Test'
    wrapper.vm.email = 'dup@example.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockErrorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Email already exists' })
    )
  })

  it('resets inProgress to false after successful submission', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.name = 'Test'
    wrapper.vm.email = 'a@b.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.inProgress).toBe(false)
  })

  it('resets inProgress to false after failed submission', async () => {
    mockRegister.mockRejectedValueOnce({
      response: { data: { userMessage: 'fail' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.name = 'Test'
    wrapper.vm.email = 'a@b.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.inProgress).toBe(false)
  })

  it('does not submit when consent is required but not agreed', async () => {
    mockGetUserConsentApi.mockResolvedValueOnce({ enabled: true })

    const wrapper = mountComponent()
    await flushPromises()

    // consent is enabled but aggreed is false
    wrapper.vm.name = 'Test'
    wrapper.vm.email = 'a@b.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockRegister).not.toHaveBeenCalled()
  })

  it('increments captchaRenderCount after submission', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    // captchaRenderCount starts at 0 for a fresh component
    expect(wrapper.vm.captchaRenderCount).toBe(0)

    wrapper.vm.name = 'Test'
    wrapper.vm.email = 'a@b.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.captchaRenderCount).toBeGreaterThan(0)
  })
})
