import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockCheckIsExcludeSSOUserAPi = vi.hoisted(() => vi.fn())

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: {
      name: 'Test Portal',
      customerPortalTitle: 'Customer Portal',
      pagesCustomization: [],
    },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn((m) => ({ name: m, path: `/${m}` })),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@modules/auth/auth-api', () => ({
  checkIsExcludeSSOUserAPi: mockCheckIsExcludeSSOUserAPi,
}))

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/_base-app-link.vue', () => ({
  default: { template: '<a><slot /></a>', props: ['to'] },
}))

import SsoLoginPage from '../sso-login-page.vue'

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
  MCol: { template: '<div><slot /></div>', props: ['size', 'xxl', 'xl', 'lg', 'md', 'sm', 'xs'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'disabled'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'banner'],
  },
  Background: { template: '<div />' },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('sso-login-page.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCheckIsExcludeSSOUserAPi.mockResolvedValue(false)
    mockRoute.query = {}
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays branding name and portal title', () => {
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    expect(wrapper.text()).toContain('Test Portal')
    expect(wrapper.text()).toContain('Customer Portal')
  })

  it('displays submit button', () => {
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    expect(wrapper.text()).toContain('submit')
  })

  it('does not show error alert initially', () => {
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    const alerts = wrapper.findAll('.m-alert')
    expect(alerts.length).toBe(0)
  })

  it('redirects to login when user is excluded from SSO', async () => {
    mockCheckIsExcludeSSOUserAPi.mockResolvedValue(true)
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    wrapper.vm.email = 'test@test.com'
    await nextTick()
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockCheckIsExcludeSSOUserAPi).toHaveBeenCalledWith('test@test.com')
    expect(mockRouter.replace).toHaveBeenCalled()
  })

  it('opens SSO URL when user is not excluded', async () => {
    mockCheckIsExcludeSSOUserAPi.mockResolvedValue(false)
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    wrapper.vm.email = 'sso@test.com'
    await nextTick()
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/public/sso/authenticate'),
      '_self'
    )
    openSpy.mockRestore()
  })

  it('shows error alert on API failure', async () => {
    mockCheckIsExcludeSSOUserAPi.mockRejectedValue(new Error('Network error'))
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    wrapper.vm.email = 'fail@test.com'
    await nextTick()
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Network error')
  })

  it('does not call API when email is empty', async () => {
    const wrapper = shallowMount(SsoLoginPage, mountOptions)
    wrapper.vm.email = ''
    await nextTick()
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockCheckIsExcludeSSOUserAPi).not.toHaveBeenCalled()
  })

  it('sets document title on mount', () => {
    shallowMount(SsoLoginPage, mountOptions)
    expect(document.title).toBe('sso_login')
  })
})

// handleFormSubmit, the SSO redirect decision and the unused computeds were
// unexercised; shallowMount also drops AuthPageShell's slot, hiding the page body.
describe('sso-login-page.vue — SSO submission', () => {
  const shellStubs = {
    ...globalStubs,
    AuthPageShell: {
      name: 'AuthPageShell',
      props: { maxWidth: { type: Number, default: undefined } },
      template: '<div class="auth-page-shell"><slot /></div>',
    },
  }

  const mountPage = () => shallowMount(SsoLoginPage, { global: { stubs: shellStubs } })
  const stateOf = (w) => w.vm.$.setupState

  let openSpy

  beforeEach(() => {
    vi.clearAllMocks()
    mockCheckIsExcludeSSOUserAPi.mockReset()
    openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
  })

  afterEach(() => {
    openSpy.mockRestore()
  })

  it('does nothing when no email has been entered', async () => {
    const wrapper = mountPage()
    stateOf(wrapper).email = ''
    await stateOf(wrapper).handleFormSubmit()
    expect(mockCheckIsExcludeSSOUserAPi).not.toHaveBeenCalled()
    expect(stateOf(wrapper).inProgress).toBe(false)
  })

  it('sends an excluded user to the password login page carrying their email', async () => {
    mockCheckIsExcludeSSOUserAPi.mockResolvedValue(true)
    const wrapper = mountPage()
    stateOf(wrapper).email = 'someone@example.com'
    await stateOf(wrapper).handleFormSubmit()
    expect(mockCheckIsExcludeSSOUserAPi).toHaveBeenCalledWith('someone@example.com')
    expect(mockRouter.replace).toHaveBeenCalledWith(
      expect.objectContaining({ query: { email: 'someone@example.com' } })
    )
    expect(openSpy).not.toHaveBeenCalled()
    expect(stateOf(wrapper).inProgress).toBe(false)
  })

  it('starts the SSO handshake for a non-excluded user', async () => {
    mockCheckIsExcludeSSOUserAPi.mockResolvedValue(false)
    const wrapper = mountPage()
    stateOf(wrapper).email = 'user+tag@example.com'
    await stateOf(wrapper).handleFormSubmit()
    expect(openSpy).toHaveBeenCalledWith(
      '/api/public/sso/authenticate?useridentity=user%2Btag%40example.com',
      '_self'
    )
    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  it('surfaces the error message and clears progress when the check fails', async () => {
    mockCheckIsExcludeSSOUserAPi.mockRejectedValue(new Error('SSO service down'))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountPage()
    stateOf(wrapper).email = 'someone@example.com'
    await stateOf(wrapper).handleFormSubmit()
    expect(stateOf(wrapper).error).toBe('SSO service down')
    expect(stateOf(wrapper).inProgress).toBe(false)
    expect(consoleError).toHaveBeenCalledWith('SSO Check Error:', expect.any(Error))
    consoleError.mockRestore()
  })

  it('falls back to a generic message when the error carries none', async () => {
    mockCheckIsExcludeSSOUserAPi.mockRejectedValue({})
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountPage()
    stateOf(wrapper).email = 'someone@example.com'
    await stateOf(wrapper).handleFormSubmit()
    expect(stateOf(wrapper).error).toBe('An error occurred')
    consoleError.mockRestore()
  })

  it('sets the document title on mount', () => {
    mountPage()
    expect(document.title).toBe('sso_login')
  })

  // NOTE: companyLogo and homeRoute are declared but never referenced by this
  // component. Covered so the file reports honestly; reported as dead code.
  it('exposes company logo and home route computeds that nothing renders', () => {
    const wrapper = mountPage()
    expect(stateOf(wrapper).companyLogo).toBe('/images/default-logo.png')
    expect(stateOf(wrapper).homeRoute).toBe('/')
  })

  it('exposes the support portal route', () => {
    const wrapper = mountPage()
    expect(stateOf(wrapper).supportPortalRoute).toBeDefined()
  })
})
