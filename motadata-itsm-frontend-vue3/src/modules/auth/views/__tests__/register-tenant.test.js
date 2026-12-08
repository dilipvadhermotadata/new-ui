import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { onMounted } from 'vue'

// Polyfill onMounted globally for source file that doesn't import it
globalThis.onMounted = onMounted

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockRegisterTenantApi = vi.hoisted(() => vi.fn())

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('moment-timezone', () => ({
  default: { tz: { guess: () => 'America/New_York' } },
}))

vi.mock('@modules/auth/auth-api', () => ({
  registerTenantApi: mockRegisterTenantApi,
}))

vi.mock('@modules/auth/config', () => ({ default: { translationKey: 'auth' } }))

vi.mock('@modules/auth/components/register.svg', () => ({ default: { template: '<svg />' } }))
vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}))

import RegisterTenant from '../register-tenant.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size', 'sm'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'disabled'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: { template: '<div><slot /></div>', props: ['type', 'closable', 'banner'] },
  MInput: { template: '<div />', props: ['value'] },
  Background: { template: '<div />' },
  PasswordInput: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
  RegisterImage: { template: '<svg />' },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('register-tenant.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRegisterTenantApi.mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays register heading', () => {
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    expect(wrapper.text()).toContain('register')
  })

  it('does not show error alert initially', () => {
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    expect(wrapper.text()).not.toContain('failed_registration')
  })

  it('shows login link', () => {
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    expect(wrapper.text()).toContain('login')
  })

  it('calls registerTenantApi on form submit and redirects on success', async () => {
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockRegisterTenantApi).toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows error alert when registration fails', async () => {
    mockRegisterTenantApi.mockRejectedValue({
      response: { data: { userMessage: 'Registration failed' } },
    })
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('failed_registration')
  })

  it('does not redirect on registration failure', async () => {
    mockRegisterTenantApi.mockRejectedValue({
      response: { data: { userMessage: 'err' } },
    })
    const wrapper = shallowMount(RegisterTenant, mountOptions)
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  it('sets document title on mount', () => {
    shallowMount(RegisterTenant, mountOptions)
    expect(document.title).toBe('register')
  })
})

describe('register-tenant.vue — header rendering', () => {
  // shallowMount auto-stubs AuthPageShell, which drops its default slot and with it
  // the whole page body; this stub renders the slot so the header is exercised.
  const shellStubs = {
    ...globalStubs,
    AuthPageShell: {
      name: 'AuthPageShell',
      props: { maxWidth: { type: Number, default: undefined } },
      template: '<div class="auth-page-shell"><slot /></div>',
    },
  }

  it('renders the register heading inside the auth shell', () => {
    const wrapper = shallowMount(RegisterTenant, { global: { stubs: shellStubs } })
    expect(wrapper.find('.auth-header').exists()).toBe(true)
    expect(wrapper.find('h1.auth-title').text()).toBe('register')
  })
})
