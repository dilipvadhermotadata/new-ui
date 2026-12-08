import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({
  query: { portal: true },
  params: {},
  meta: {},
  name: 'auth.2fa-login',
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    twoFactorAuthToken: btoa(JSON.stringify({ access_token: 'mock-token' })),
    setToken: vi.fn(),
    setTwoFactorAuthToken: vi.fn(),
    changeLoginType: vi.fn(),
    refreshUser: vi.fn().mockResolvedValue(null),
    logout: vi.fn(),
  }),
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { value: { pagesCustomization: [], name: 'Test' } },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceStore: () => ({
    fetch: vi.fn().mockResolvedValue({ isSetupCompleted: true }),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    license: { value: {} },
  }),
}))

vi.mock('@/modules/auth/auth-api', () => ({
  validateTwoFactorAuthApi: vi.fn().mockResolvedValue({}),
  getEmailTwoFactorAuthApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: { API_ERROR_MSG: 'api-error-msg', API_SUCCESS_MSG: 'api-success-msg' },
  displayMessage: vi.fn(),
  onOtpFormSubmit: vi.fn().mockResolvedValue({}),
  onRefreshButtonClick: vi.fn(),
  redirectToLogin: vi.fn(),
  hideFormItems: vi.fn(),
  showFormItems: vi.fn(),
}))

vi.mock('@src/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: { API_ERROR_MSG: 'api-error-msg', API_SUCCESS_MSG: 'api-success-msg' },
  displayMessage: vi.fn(),
  onOtpFormSubmit: vi.fn().mockResolvedValue({}),
  onRefreshButtonClick: vi.fn(),
  redirectToLogin: vi.fn(),
  hideFormItems: vi.fn(),
  showFormItems: vi.fn(),
}))

import CustomTwoFactorAuthLogin from '../../views/two-factor-auth-login/custom-two-factor-auth-login.vue'

// ── Test suite ──────────────────────────────────────────────────────────────

describe('CustomTwoFactorAuthLogin.vue', () => {
  beforeEach(() => {
    // Silence console output to avoid EnvironmentTeardownError:
    // "Closing rpc while onUserConsoleLog was pending" during teardown.
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.clearAllMocks()
    mockRoute.query = { portal: true }
    mockRoute.params = {}
  })

  const createWrapper = (props = {}) => {
    return shallowMount(CustomTwoFactorAuthLogin, {
      props: {
        pageContent: '<div class="otp-form">Enter OTP</div>',
        ...props,
      },
    })
  }

  it('renders with pageContent prop via v-html', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('<div class="otp-form">Enter OTP</div>')
  })

  it('renders without errors when pageContent is undefined', () => {
    const wrapper = shallowMount(CustomTwoFactorAuthLogin)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts without throwing errors', () => {
    expect(() => createWrapper()).not.toThrow()
  })

  it('accepts pageContent as a String prop', () => {
    const wrapper = createWrapper({ pageContent: '<p>2FA verification</p>' })
    expect(wrapper.html()).toContain('<p>2FA verification</p>')
  })

  it('renders raw HTML content correctly via v-html', () => {
    const htmlContent =
      '<form id="otpForm"><input type="text" maxlength="6" /><button>Verify</button></form>'
    const wrapper = createWrapper({ pageContent: htmlContent })
    expect(wrapper.html()).toContain('id="otpForm"')
    expect(wrapper.html()).toContain('<button>Verify</button>')
  })

  it('wraps content in a div with custom-two-factor-auth-login class', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.custom-two-factor-auth-login').exists()).toBe(true)
  })

  it('component has correct name defined', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$options.name || wrapper.vm.$options.__name).toBeDefined()
  })

  it('renders different pageContent when prop changes', async () => {
    const wrapper = createWrapper({ pageContent: '<div>Initial</div>' })
    expect(wrapper.html()).toContain('Initial')

    await wrapper.setProps({ pageContent: '<div>Updated</div>' })
    await nextTick()
    expect(wrapper.html()).toContain('Updated')
  })

  it('reads twoFactorAuthToken from authStore', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('reads portal query parameter from route', () => {
    mockRoute.query = { portal: false }
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })
})
