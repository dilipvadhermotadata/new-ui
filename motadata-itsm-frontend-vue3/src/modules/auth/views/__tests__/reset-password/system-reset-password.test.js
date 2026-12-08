import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: { uarToken: 'valid-token-123' }, params: {}, meta: {}, name: '' }))
const mockValidateTokenApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockChangePasswordApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockFetchTenantPrefrences = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@modules/auth/auth-api', () => ({
  validatePasswordResetTokenApi: mockValidateTokenApi,
  changePasswordApi: mockChangePasswordApi,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchTenantPreferences: mockFetchTenantPrefrences,
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/_base-form.vue', () => ({
  default: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
}))
vi.mock('@components/_base-form-item.vue', () => ({
  default: { template: '<div><slot /></div>', props: ['modelValue', 'rules', 'validationLabel', 'placeholder'] },
}))
vi.mock('@components/_base-app-link.vue', () => ({
  default: { template: '<a><slot /></a>', props: ['to'] },
}))
vi.mock('@components/password-input.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'placeholder', 'validationLabel', 'rules'] },
}))

import SystemResetPassword from '../../reset-password/system-reset-password.vue'

const globalStubs = {
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', props: ['loading', 'type', 'disabled'] },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: { template: '<div class="m-alert"><slot /></div>', props: ['type', 'closable', 'showIcon', 'banner'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
  PasswordInput: { template: '<div />', props: ['modelValue', 'placeholder', 'validationLabel', 'rules'] },
}

const mountComponent = () => {
  return mount(SystemResetPassword, {
    global: { stubs: globalStubs },
  })
}

describe('SystemResetPassword', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { uarToken: 'valid-token-123' }
    mockValidateTokenApi.mockResolvedValue({})
    mockChangePasswordApi.mockResolvedValue({})
  })

  it('renders without errors after token validation', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('validates the uarToken on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockValidateTokenApi).toHaveBeenCalledWith('valid-token-123')
  })

  it('fetches tenant preferences on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetchTenantPrefrences).toHaveBeenCalled()
  })

  it('redirects to login if no uarToken in query', async () => {
    mockRoute.query = {}
    mountComponent()
    await flushPromises()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows linkError when token validation fails (non-404)', async () => {
    mockValidateTokenApi.mockRejectedValueOnce({
      response: { status: 400, data: { userMessage: 'Token expired' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.linkError).toBe('Token expired')
    // Form should NOT be shown when linkError is set
    expect(wrapper.vm.loading).toBe(false)
  })

  it('redirects to 404 when token validation returns 404', async () => {
    mockValidateTokenApi.mockRejectedValueOnce({
      response: { status: 404, data: {} },
    })

    mountComponent()
    await flushPromises()

    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('calls changePasswordApi on form submit and redirects on success', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = 'newPass123!'
    wrapper.vm.confirmPassword = 'newPass123!'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockChangePasswordApi).toHaveBeenCalledWith(
      { password: 'newPass123!' },
      'valid-token-123'
    )
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows error when changePasswordApi fails', async () => {
    mockChangePasswordApi.mockRejectedValueOnce({
      response: { data: { userMessage: 'Password too weak' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = 'weak'
    wrapper.vm.confirmPassword = 'weak'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.error).toBe('Password too weak')
    expect(wrapper.vm.inProgress).toBe(false)
  })

  it('shows generic error when changePasswordApi fails without userMessage', async () => {
    mockChangePasswordApi.mockRejectedValueOnce({})

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = 'pass'
    wrapper.vm.confirmPassword = 'pass'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.error).toBe('error')
  })

  it('displays reset_password heading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('reset_password')
  })
})
