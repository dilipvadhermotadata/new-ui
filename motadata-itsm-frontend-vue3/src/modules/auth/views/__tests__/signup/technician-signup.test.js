import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({
  query: { uarToken: 'valid-uar-token', token: 'encrypted-token' },
  params: {},
  meta: {},
  name: '',
}))
const mockTechnicianSignupApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockSuccessNotification = vi.hoisted(() => vi.fn())
const mockErrorNotification = vi.hoisted(() => vi.fn())
const mockGetDecryptedPassword = vi.hoisted(() =>
  vi.fn().mockReturnValue(JSON.stringify({ name: 'John Doe', email: 'john@example.com' }))
)

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@modules/auth/auth-api', () => ({
  technicianSignupApi: mockTechnicianSignupApi,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test Portal', technicianPortalTitle: 'Tech Portal', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: mockSuccessNotification,
    errorNotification: mockErrorNotification,
  }),
}))

vi.mock('@utils/password', () => ({
  getDecryptedPassword: mockGetDecryptedPassword,
  getEncryptedPassword: vi.fn((v) => v),
}))

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))

import TechnicianSignup from '../../signup/technician-signup.vue'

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
  FlotoLink: { template: '<a><slot /></a>', props: ['to', 'asButton', 'variant'] },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder', 'readonly'],
  },
  Background: { template: '<div />' },
}

const mountComponent = () => {
  return mount(TechnicianSignup, {
    global: { stubs: globalStubs },
  })
}

describe('TechnicianSignup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { uarToken: 'valid-uar-token', token: 'encrypted-token' }
    mockGetDecryptedPassword.mockReturnValue(
      JSON.stringify({ name: 'John Doe', email: 'john@example.com' })
    )
    mockTechnicianSignupApi.mockResolvedValue({})
  })

  it('renders without errors after mount', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('decrypts token and populates name and email on mount', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    expect(mockGetDecryptedPassword).toHaveBeenCalledWith('encrypted-token')
    expect(wrapper.vm.name).toBe('John Doe')
    expect(wrapper.vm.email).toBe('john@example.com')
  })

  it('displays signup heading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('signup')
  })

  it('shows technician portal title', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('Tech Portal')
  })

  it('calls technicianSignupApi on form submit', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockTechnicianSignupApi).toHaveBeenCalledWith(
      { name: 'John Doe', email: 'john@example.com' },
      'valid-uar-token'
    )
  })

  it('shows success notification and redirects to login on success', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockSuccessNotification).toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows error notification when signup fails', async () => {
    mockTechnicianSignupApi.mockRejectedValueOnce({
      response: { data: { userMessage: 'Token expired' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockErrorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Token expired' })
    )
    expect(wrapper.vm.error).toBe('Token expired')
  })

  it('sets error when no uarToken in query', async () => {
    mockRoute.query = {}

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.error).toBeTruthy()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('sets error when token decryption fails', async () => {
    mockGetDecryptedPassword.mockImplementation(() => {
      throw new Error('Decryption failed')
    })

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.error).toBeTruthy()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('does not call API if uarToken is missing on submit', async () => {
    mockRoute.query = { token: 'some-token' }
    // getDecryptedPassword still returns valid data
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    // handleSignup checks for uarToken and returns early
    expect(mockTechnicianSignupApi).not.toHaveBeenCalled()
  })

  it('sets inProgress to false after submission completes', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.inProgress).toBe(false)
  })
})
