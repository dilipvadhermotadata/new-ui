import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: {},
  name: 'auth.forgot-password',
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    setToken: vi.fn(),
    logout: vi.fn(),
  }),
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { value: { pagesCustomization: [], name: 'Test' } },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

const mockLoginMethod = vi.hoisted(() => ({ value: 'email_and_logon_name' }))

vi.mock('@/state/user-security-config', () => ({
  useUserSecurityConfigStore: () => ({
    fetch: vi.fn().mockResolvedValue({}),
    get loginMethod() {
      return mockLoginMethod.value
    },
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

const mockForgotPasswordApi = vi.hoisted(() => vi.fn())

vi.mock('@/modules/auth/auth-api', () => ({
  forgotPasswordApi: (...args) => mockForgotPasswordApi(...args),
}))

const mockGenerateCaptchaApi = vi.hoisted(() => vi.fn())
const mockIsCaptchaEnabled = vi.hoisted(() => vi.fn())
const mockRecaptchaLoad = vi.hoisted(() => vi.fn())

vi.mock('@/components/captcha/api', () => ({
  gerateCaptchaApi: (...args) => mockGenerateCaptchaApi(...args),
}))

vi.mock('@/components/captcha/utils', () => ({
  isCaptchaEnabled: (...args) => mockIsCaptchaEnabled(...args),
}))

vi.mock('recaptcha-v3', () => ({
  load: (...args) => mockRecaptchaLoad(...args),
}))

const mockForgotFormSubmit = vi.hoisted(() => vi.fn())
const mockDisplayMessage = vi.hoisted(() => vi.fn())
const mockCreateCaptchaImage = vi.hoisted(() => vi.fn())
const mockOnRefreshButtonClick = vi.hoisted(() => vi.fn())
const mockHideFormItems = vi.hoisted(() => vi.fn())

// both specifiers resolve to the same module — they must share the spies, or the
// second factory silently overrides the first
vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: {},
  onForgotPasswordFormSubmit: (...args) => mockForgotFormSubmit(...args),
  displayMessage: mockDisplayMessage,
  createCaptchaImage: mockCreateCaptchaImage,
  onRefreshButtonClick: mockOnRefreshButtonClick,
  hideFormItems: mockHideFormItems,
}))

vi.mock('@src/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: {},
  onForgotPasswordFormSubmit: (...args) => mockForgotFormSubmit(...args),
  displayMessage: mockDisplayMessage,
  createCaptchaImage: mockCreateCaptchaImage,
  onRefreshButtonClick: mockOnRefreshButtonClick,
  hideFormItems: mockHideFormItems,
}))

import CustomForgotPassword from '../../forgot-password/custom-forgot-password.vue'

// Every instance schedules deferred initialisation. A wrapper left mounted fires its
// timers inside a later test, so every block must unmount what it created.
const allWrappers = []
const keep = (w) => {
  allWrappers.push(w)
  return w
}
const unmountAll = () => {
  allWrappers.splice(0).forEach((w) => {
    try {
      w.unmount()
    } catch {
      /* already unmounted */
    }
  })
}

// ── Test suite ──────────────────────────────────────────────────────────────

describe('CustomForgotPassword.vue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    mockRoute.query = {}
    mockRoute.params = {}
  })

  afterEach(() => {
    // unmounting does not cancel timers these components already scheduled, so the
    // block runs on fake timers and discards anything still pending
    unmountAll()
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  const createWrapper = (props = {}) => {
    return keep(
      shallowMount(CustomForgotPassword, {
        props: {
          pageContent: '<div class="forgot-password-form">Forgot Password</div>',
          ...props,
        },
      })
    )
  }

  it('renders with pageContent prop via v-html', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('<div class="forgot-password-form">Forgot Password</div>')
  })

  it('renders without errors when pageContent is undefined', () => {
    const wrapper = keep(shallowMount(CustomForgotPassword))
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts without throwing errors', () => {
    expect(() => createWrapper()).not.toThrow()
  })

  it('accepts pageContent as a String prop', () => {
    const wrapper = createWrapper({ pageContent: '<p>Reset link</p>' })
    expect(wrapper.html()).toContain('<p>Reset link</p>')
  })

  it('renders raw HTML content correctly via v-html', () => {
    const htmlContent =
      '<form id="forgotForm"><input type="email" /><button>Send Reset Link</button></form>'
    const wrapper = createWrapper({ pageContent: htmlContent })
    expect(wrapper.html()).toContain('id="forgotForm"')
    expect(wrapper.html()).toContain('<button>Send Reset Link</button>')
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

  it('renders empty inner div when no pageContent is provided', () => {
    const wrapper = keep(shallowMount(CustomForgotPassword))
    const innerDiv = wrapper.find('div > div')
    expect(innerDiv.exists()).toBe(true)
    expect(innerDiv.text()).toBe('')
  })

  it('handles form-like HTML structures in pageContent', () => {
    const formHtml = `
      <div class="container">
        <h2>Forgot Password</h2>
        <p>Enter your email to receive a reset link</p>
        <input type="email" placeholder="Email" />
        <button>Submit</button>
      </div>
    `
    const wrapper = createWrapper({ pageContent: formHtml })
    expect(wrapper.html()).toContain('Forgot Password')
    expect(wrapper.html()).toContain('Submit')
  })

  it('initializes custom page on mount when pageContent is provided', () => {
    const wrapper = createWrapper()
    // Component should mount and begin initialization
    expect(wrapper.exists()).toBe(true)
  })
})

// initializeCustomPage awaits a 100ms DOM-ready delay and the pageContent watcher
// defers it a further 100ms, so no existing test reaches the captcha / form-submit /
// reCAPTCHA body.
describe('CustomForgotPassword — deferred page initialisation', () => {
  const mounted = []

  const track = (w) => {
    mounted.push(w)
    keep(w)
    return w
  }

  const mountAndInit = async (props = {}) => {
    const wrapper = shallowMount(CustomForgotPassword, {
      props: { pageContent: '<div class="forgot-form" />', ...props },
    })
    await vi.advanceTimersByTimeAsync(300)
    return track(wrapper)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    mockLoginMethod.value = 'email_and_logon_name'
    mockIsCaptchaEnabled.mockReturnValue(false)
    mockGenerateCaptchaApi.mockResolvedValue({ data: { captchaImage: 'img', token: 'tok' } })
    mockForgotFormSubmit.mockResolvedValue({})
    mockRecaptchaLoad.mockResolvedValue({ execute: vi.fn() })
  })

  afterEach(() => {
    // unmount every component this block created — a wrapper left alive keeps its
    // watcher and pending timers, which then fire inside the next test
    unmountAll()
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  describe('login-method placeholder', () => {
    it.each([
      ['email_only', 'email'],
      ['logon_name_only', 'logon_name'],
      ['email_and_logon_name', 'email_or_logon'],
      ['something_else', 'email_or_logon'],
    ])('resolves the placeholder for %s', async (method, expected) => {
      mockLoginMethod.value = method
      const wrapper = await mountAndInit()
      expect(wrapper.vm.$.setupState.emailValidationPlaceholder).toBe(expected)
    })

    it('falls back to email_and_logon_name when the store has no login method', async () => {
      mockLoginMethod.value = null
      const wrapper = await mountAndInit()
      expect(wrapper.vm.$.setupState.loginMethod).toBe('email_and_logon_name')
    })

    it('hides the form items that do not apply to the login method', async () => {
      mockLoginMethod.value = 'email_only'
      await mountAndInit()
      expect(mockHideFormItems).toHaveBeenCalledWith('email_only')
    })
  })

  describe('captcha', () => {
    it('skips captcha setup when captcha is disabled', async () => {
      mockIsCaptchaEnabled.mockReturnValue(false)
      await mountAndInit()
      expect(mockGenerateCaptchaApi).not.toHaveBeenCalled()
      expect(mockCreateCaptchaImage).not.toHaveBeenCalled()
      expect(mockOnRefreshButtonClick).not.toHaveBeenCalled()
    })

    it('fetches the captcha, draws it and wires the refresh button when enabled', async () => {
      mockIsCaptchaEnabled.mockReturnValue(true)
      await mountAndInit()
      expect(mockGenerateCaptchaApi).toHaveBeenCalledWith('forgotPasswordCaptcha')
      expect(mockCreateCaptchaImage).toHaveBeenCalledWith({ captchaImage: 'img', token: 'tok' })
      expect(mockOnRefreshButtonClick).toHaveBeenCalledWith(expect.any(Function))
    })

    it('logs but survives a captcha fetch failure', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockIsCaptchaEnabled.mockReturnValue(true)
      mockGenerateCaptchaApi.mockRejectedValue(new Error('captcha down'))
      await expect(mountAndInit()).resolves.toBeDefined()
      expect(consoleError).toHaveBeenCalledWith(
        'Failed to fetch captcha config:',
        expect.any(Error)
      )
      consoleError.mockRestore()
    })
  })

  describe('form submission', () => {
    it('wires the forgot-password api with an error handler and the captcha state', async () => {
      await mountAndInit()
      expect(mockForgotFormSubmit).toHaveBeenCalled()
      const [api, errorHandler, captchaState] = mockForgotFormSubmit.mock.calls[0]
      expect(typeof api).toBe('function')
      expect(typeof errorHandler).toBe('function')
      expect(captchaState).toEqual({ captcha: '', token: null })
    })

    it('confirms the email was sent and returns to login after the delay', async () => {
      await mountAndInit()
      await vi.advanceTimersByTimeAsync(0)
      expect(mockDisplayMessage).toHaveBeenCalledWith('check_email', 'success')
      expect(mockRouter.push).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(2000)
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
    })

    it('logs but does not rethrow when submission fails', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockForgotFormSubmit.mockRejectedValue(new Error('submit failed'))
      await expect(mountAndInit()).resolves.toBeDefined()
      await vi.advanceTimersByTimeAsync(0)
      expect(consoleError).toHaveBeenCalledWith('Forgot password error:', expect.any(Error))
      consoleError.mockRestore()
    })

    it('shows the server error and leaves the captcha alone when it is disabled', async () => {
      mockIsCaptchaEnabled.mockReturnValue(false)
      await mountAndInit()
      const errorHandler = mockForgotFormSubmit.mock.calls[0][1]
      mockDisplayMessage.mockClear()
      mockGenerateCaptchaApi.mockClear()
      errorHandler('No such account')
      expect(mockDisplayMessage).toHaveBeenCalledWith('No such account', 'error')
      expect(mockGenerateCaptchaApi).not.toHaveBeenCalled()
    })

    it('refreshes the captcha after a failed submission when captcha is enabled', async () => {
      mockIsCaptchaEnabled.mockReturnValue(true)
      await mountAndInit()
      const errorHandler = mockForgotFormSubmit.mock.calls[0][1]
      mockDisplayMessage.mockClear()
      mockGenerateCaptchaApi.mockClear()
      errorHandler('No such account')
      expect(mockDisplayMessage).toHaveBeenCalledWith('No such account', 'error')
      expect(mockGenerateCaptchaApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('reCAPTCHA', () => {
    it('does not load reCAPTCHA when the captcha config does not ask for it', async () => {
      mockIsCaptchaEnabled.mockReturnValue(true)
      await mountAndInit()
      expect(mockRecaptchaLoad).not.toHaveBeenCalled()
    })

    it('does not load reCAPTCHA when the site key is missing', async () => {
      mockIsCaptchaEnabled.mockReturnValue(true)
      mockGenerateCaptchaApi.mockResolvedValue({ data: { recaptchaEnabled: true } })
      await mountAndInit()
      expect(mockRecaptchaLoad).not.toHaveBeenCalled()
    })

    it('loads reCAPTCHA with the configured site key', async () => {
      mockIsCaptchaEnabled.mockReturnValue(true)
      mockGenerateCaptchaApi.mockResolvedValue({
        data: { recaptchaEnabled: true, recaptchaSiteKey: 'site-key-1' },
      })
      await mountAndInit()
      expect(mockRecaptchaLoad).toHaveBeenCalledWith('site-key-1', { autoHideBadge: true })
    })

    it('logs but survives a reCAPTCHA load failure', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockIsCaptchaEnabled.mockReturnValue(true)
      mockGenerateCaptchaApi.mockResolvedValue({
        data: { recaptchaEnabled: true, recaptchaSiteKey: 'site-key-1' },
      })
      mockRecaptchaLoad.mockRejectedValue(new Error('recaptcha down'))
      await expect(mountAndInit()).resolves.toBeDefined()
      expect(consoleError).toHaveBeenCalledWith('Failed to load reCAPTCHA:', expect.any(Error))
      consoleError.mockRestore()
    })
  })

  describe('initialisation triggers', () => {
    it('does not initialise while there is no page content', async () => {
      track(shallowMount(CustomForgotPassword, { props: { pageContent: undefined } }))
      await vi.advanceTimersByTimeAsync(300)
      expect(mockForgotFormSubmit).not.toHaveBeenCalled()
    })

    it('re-initialises when the page content arrives later', async () => {
      const wrapper = track(
        shallowMount(CustomForgotPassword, { props: { pageContent: undefined } })
      )
      await vi.advanceTimersByTimeAsync(300)
      const before = mockForgotFormSubmit.mock.calls.length
      await wrapper.setProps({ pageContent: '<div class="forgot-form" />' })
      await vi.advanceTimersByTimeAsync(300)
      expect(mockForgotFormSubmit.mock.calls.length).toBeGreaterThan(before)
    })
  })
})
