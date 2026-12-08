import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockValidateMultiFactorAuthRecoveryApi = vi.hoisted(() => vi.fn())
const mockSetToken = vi.hoisted(() => vi.fn())
const mockChangeLoginType = vi.hoisted(() => vi.fn())
const mockSetTwoFactorAuthToken = vi.hoisted(() => vi.fn())
const mockRefreshUser = vi.hoisted(() => vi.fn())
const mockLogout = vi.hoisted(() => vi.fn())
const mockFetchPreferences = vi.hoisted(() => vi.fn())
const mockFetchConfigs = vi.hoisted(() => vi.fn())

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'ITSM Portal', loginScreenPreference: 'combined_login_screen', customerPortalTitle: 'CP', technicianPortalTitle: 'TP', pagesCustomization: [] },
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
    setToken: mockSetToken,
    changeLoginType: mockChangeLoginType,
    setTwoFactorAuthToken: mockSetTwoFactorAuthToken,
    refreshUser: mockRefreshUser,
    logout: mockLogout,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchPreferences: mockFetchPreferences,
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
  validateMultiFactorAuthRecoveryApi: mockValidateMultiFactorAuthRecoveryApi,
}))

vi.mock('@src/modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/password-input.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'placeholder', 'validationLabel', 'rules'] },
}))

import MultiFactorAuthRecovery from '../multi-factor-auth-recovery.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: { template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>', props: ['layout'] },
  FlotoFormItem: { template: '<div><slot /></div>', props: ['modelValue', 'rules', 'validationLabel'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', props: ['loading', 'type'] },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: { template: '<div class="m-alert"><slot /></div>', props: ['type', 'closable', 'banner'] },
  Background: { template: '<div />' },
  PasswordInput: { template: '<div />', props: ['modelValue', 'placeholder', 'validationLabel', 'rules'] },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('multi-factor-auth-recovery.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockValidateMultiFactorAuthRecoveryApi.mockResolvedValue({})
    mockRefreshUser.mockResolvedValue(null)
    mockFetchPreferences.mockResolvedValue({ isSetupCompleted: true })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays recovery code heading', () => {
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    expect(wrapper.text()).toContain('Recovery Code')
  })

  it('displays branding name', () => {
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    expect(wrapper.text()).toContain('ITSM Portal')
  })

  it('displays verify button and login link', () => {
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    expect(wrapper.text()).toContain('verify')
    expect(wrapper.text()).toContain('login')
  })

  it('calls fetchConfigs on mount', () => {
    shallowMount(MultiFactorAuthRecovery, mountOptions)
    expect(mockFetchConfigs).toHaveBeenCalled()
  })

  it('calls validateMultiFactorAuthRecoveryApi on form submit', async () => {
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    wrapper.vm.password = 'recovery-code'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockValidateMultiFactorAuthRecoveryApi).toHaveBeenCalledWith('mock-token', 'recovery-code')
  })

  it('sets token and refreshes user on successful recovery', async () => {
    mockValidateMultiFactorAuthRecoveryApi.mockResolvedValue({})
    mockRefreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
    mockFetchPreferences.mockResolvedValue({ isSetupCompleted: true })
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    wrapper.vm.password = 'recovery-code'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockSetToken).toHaveBeenCalled()
    expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
    expect(mockRefreshUser).toHaveBeenCalledWith({ pageReload: true })
  })

  it('redirects to dashboard for technician user after recovery', async () => {
    mockValidateMultiFactorAuthRecoveryApi.mockResolvedValue({})
    mockRefreshUser.mockResolvedValue({ id: 1, userType: 'technician' })
    mockFetchPreferences.mockResolvedValue({ isSetupCompleted: true })
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    wrapper.vm.password = 'recovery-code'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('redirects to login on 401 error', async () => {
    mockValidateMultiFactorAuthRecoveryApi.mockRejectedValue({ response: { status: 401 } })
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    wrapper.vm.password = 'bad-code'
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('does not call API when password is empty', async () => {
    const wrapper = shallowMount(MultiFactorAuthRecovery, mountOptions)
    wrapper.vm.password = ''
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockValidateMultiFactorAuthRecoveryApi).not.toHaveBeenCalled()
  })

  it('sets document title on mount', () => {
    shallowMount(MultiFactorAuthRecovery, mountOptions)
    expect(document.title).toBe('login')
  })
})
