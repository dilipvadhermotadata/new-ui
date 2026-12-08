import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockSetTwoFactorAuthToken = vi.hoisted(() => vi.fn())
const mockFetch = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

// Mirrors the real brandingStore action surface (fetch/init/updateBranding/destroy).
// `fetchBranding` is deliberately absent — it exists only on the useBrandingMethods()
// helper, NOT on the store. Adding it here would hide caller/store contract drift.
vi.mock('@state/branding/brandingStore', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test Portal', loginScreenPreference: 'combined_login_screen', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: mockFetch,
    init: vi.fn(),
    updateBranding: vi.fn(),
    destroy: vi.fn(),
  }),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    twoFactorAuthToken: 'mock-tfa-token',
    setTwoFactorAuthToken: mockSetTwoFactorAuthToken,
  }),
}))

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/_base-app-link.vue', () => ({
  default: { template: '<a><slot /></a>', props: ['to'] },
}))

import SystemTwoFactorAuthLogin from '../../two-factor-auth-login/system-two-factor-auth-login.vue'

const TwoFactorVerificationStub = {
  template: '<div class="tfa-stub"><button class="tfa-submit" @click="$emit(\'submit\', { code: \'123456\' })">Submit</button><button class="tfa-restart" @click="$emit(\'restart-two-factor-verification\')">Restart</button></div>',
  props: ['mfaContext', 'mfaMethod', 'inProgress', 'hasSSOConfigured'],
}

const globalStubs = {
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', props: ['loading', 'type', 'disabled'] },
  MIcon: { template: '<i />', props: ['name'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  TwoFactorVerification: TwoFactorVerificationStub,
}

const mountComponent = () => {
  return mount(SystemTwoFactorAuthLogin, {
    global: { stubs: globalStubs },
  })
}

describe('SystemTwoFactorAuthLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockFetch.mockResolvedValue({})
  })

  it('renders without errors after branding fetch', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('.tfa-stub').exists()).toBe(true)
  })

  it('fetches branding on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetch).toHaveBeenCalled()
  })

  it('force-refreshes branding on mount so a stale cached logo is not shown', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetch).toHaveBeenCalledWith({ force: true })
  })

  it('displays the company logo', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('img').exists()).toBe(true)
  })

  it('shows branding name for combined login screen', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('Test Portal')
  })

  it('handles submit event from TwoFactorVerification', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('.tfa-submit').trigger('click')
    await flushPromises()

    // inProgress should be false after handleSubmit completes
    expect(wrapper.vm.inProgress).toBe(false)
  })

  it('handles restart by clearing token and redirecting to login', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('.tfa-restart').trigger('click')
    await flushPromises()

    expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('sets loading to false after mount completes', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('stays in loading state while branding fetch has not resolved', async () => {
    mockFetch.mockReturnValueOnce(new Promise(() => {}))

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.loading).toBe(true)
  })

  it('sets loading to false even when branding fetch fails', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'))

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.loading).toBe(false)
  })

  it('reads portal query param for isCurrentLoginForPortal', async () => {
    mockRoute.query = { portal: 'true' }

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.isCurrentLoginForPortal).toBe('true')
  })
})
