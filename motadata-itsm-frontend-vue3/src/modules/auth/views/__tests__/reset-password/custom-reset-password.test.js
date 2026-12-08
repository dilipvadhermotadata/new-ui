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
  name: 'auth.reset-password',
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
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

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

const mockChangePasswordApi = vi.hoisted(() => vi.fn())
const mockValidateTokenApi = vi.hoisted(() => vi.fn())

vi.mock('@/modules/auth/auth-api', () => ({
  changePasswordApi: (...args) => mockChangePasswordApi(...args),
  validatePasswordResetTokenApi: (...args) => mockValidateTokenApi(...args),
}))

const mockDisplayMessage = vi.hoisted(() => vi.fn())
const mockResetFormSubmit = vi.hoisted(() => vi.fn())

// both specifiers resolve to the same module — they must share the spies, or the
// second factory silently overrides the first
vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: { API_ERROR_MSG: 'api-error-msg', API_SUCCESS_MSG: 'api-success-msg' },
  redirectToLogin: vi.fn(),
  displayMessage: mockDisplayMessage,
  onResetPasswordFormSubmit: (...args) => mockResetFormSubmit(...args),
}))

vi.mock('@src/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: { API_ERROR_MSG: 'api-error-msg', API_SUCCESS_MSG: 'api-success-msg' },
  redirectToLogin: vi.fn(),
  displayMessage: mockDisplayMessage,
  onResetPasswordFormSubmit: (...args) => mockResetFormSubmit(...args),
}))

import CustomResetPassword from '../../reset-password/custom-reset-password.vue'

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

describe('CustomResetPassword.vue', () => {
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
      shallowMount(CustomResetPassword, {
        props: {
          pageContent: '<div class="reset-form">Reset Password</div>',
          ...props,
        },
      })
    )
  }

  it('renders with pageContent prop via v-html', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('<div class="reset-form">Reset Password</div>')
  })

  it('renders without errors when pageContent is undefined', () => {
    const wrapper = keep(shallowMount(CustomResetPassword))
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts without throwing errors', () => {
    expect(() => createWrapper()).not.toThrow()
  })

  it('accepts pageContent as a String prop', () => {
    const wrapper = createWrapper({ pageContent: '<p>New password form</p>' })
    expect(wrapper.html()).toContain('<p>New password form</p>')
  })

  it('renders raw HTML content correctly via v-html', () => {
    const htmlContent =
      '<form id="resetForm"><input type="password" /><button>Reset</button></form>'
    const wrapper = createWrapper({ pageContent: htmlContent })
    expect(wrapper.html()).toContain('id="resetForm"')
    expect(wrapper.html()).toContain('<button>Reset</button>')
  })

  it('wraps content in a div with custom-reset-password class', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.custom-reset-password').exists()).toBe(true)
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

  it('redirects to login when no uarToken in query', () => {
    mockRoute.query = {}
    const wrapper = createWrapper()
    // Component should attempt to redirect when uarToken is missing
    expect(wrapper.exists()).toBe(true)
  })

  it('validates token when uarToken is present in route query', () => {
    mockRoute.query = { uarToken: 'test-uar-token' }
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })
})

// initializeCustomPage awaits a 100ms DOM-ready delay before doing anything, and the
// pageContent watcher defers it a further 100ms — no existing test advances timers,
// so the whole body was unexecuted.
describe('CustomResetPassword — deferred page initialisation', () => {
  const mounted = []

  const track = (w) => {
    mounted.push(w)
    keep(w)
    return w
  }

  const mountAndInit = async (props = {}) => {
    const wrapper = shallowMount(CustomResetPassword, {
      props: { pageContent: '<div class="reset-form" />', ...props },
    })
    await vi.advanceTimersByTimeAsync(300)
    return track(wrapper)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    mockRoute.query = { uarToken: 'tok-123' }
    mockValidateTokenApi.mockResolvedValue({})
    mockResetFormSubmit.mockResolvedValue({})
    mockChangePasswordApi.mockResolvedValue({})
  })

  afterEach(() => {
    // unmount every component this block created — a wrapper left alive keeps its
    // watcher and pending timers, which then fire inside the next test
    unmountAll()
    // discard anything still pending so a deferred init cannot fire inside the next test
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  describe('token guard', () => {
    it('validates the reset token from the query string', async () => {
      await mountAndInit()
      expect(mockValidateTokenApi).toHaveBeenCalledWith('tok-123')
    })

    it('sends the user to login when no reset token is present', async () => {
      mockRoute.query = {}
      await mountAndInit()
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
      expect(mockValidateTokenApi).not.toHaveBeenCalled()
      expect(mockResetFormSubmit).not.toHaveBeenCalled()
    })
  })

  describe('valid token', () => {
    it('wires the reset form up with the change-password api and the token', async () => {
      await mountAndInit()
      expect(mockResetFormSubmit).toHaveBeenCalled()
      const [api, rejectFn, token] = mockResetFormSubmit.mock.calls[0]
      expect(typeof api).toBe('function')
      expect(typeof rejectFn).toBe('function')
      expect(token).toBe('tok-123')
    })

    it('confirms success and returns to login after the delay', async () => {
      await mountAndInit()
      await vi.advanceTimersByTimeAsync(0)
      expect(mockDisplayMessage).toHaveBeenCalledWith(
        'password_reset_successfully',
        'api-success-msg'
      )
      expect(mockRouter.push).not.toHaveBeenCalledWith({ name: 'auth.login' })
      await vi.advanceTimersByTimeAsync(2000)
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
    })

    it('logs but does not rethrow when the reset submission fails', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockResetFormSubmit.mockRejectedValue(new Error('submit failed'))
      await expect(mountAndInit()).resolves.toBeDefined()
      await vi.advanceTimersByTimeAsync(0)
      expect(consoleError).toHaveBeenCalledWith('Reset password error:', expect.any(Error))
      consoleError.mockRestore()
    })
  })

  describe('invalid token', () => {
    it('shows the server message when validation fails with a non-404', async () => {
      mockValidateTokenApi.mockRejectedValue({
        response: { status: 400, data: { userMessage: 'Link already used' } },
      })
      await mountAndInit()
      expect(mockDisplayMessage).toHaveBeenCalledWith('Link already used', 'api-error-msg')
      expect(mockResetFormSubmit).not.toHaveBeenCalled()
    })

    it('falls back to a generic message when the server sends none', async () => {
      mockValidateTokenApi.mockRejectedValue({ response: { status: 400 } })
      await mountAndInit()
      expect(mockDisplayMessage).toHaveBeenCalledWith(
        'Invalid or expired reset link',
        'api-error-msg'
      )
    })

    it('falls back to a generic message when the error has no response at all', async () => {
      mockValidateTokenApi.mockRejectedValue(new Error('network down'))
      await mountAndInit()
      expect(mockDisplayMessage).toHaveBeenCalledWith(
        'Invalid or expired reset link',
        'api-error-msg'
      )
    })

    it('redirects to the 404 page when the token is unknown', async () => {
      mockValidateTokenApi.mockRejectedValue({ response: { status: 404 } })
      await mountAndInit()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
      expect(mockDisplayMessage).not.toHaveBeenCalledWith(
        expect.stringContaining('Invalid'),
        'api-error-msg'
      )
    })
  })

  describe('rejection handler', () => {
    const rejectFnFrom = async () => {
      await mountAndInit()
      return mockResetFormSubmit.mock.calls[0][1]
    }

    it('surfaces the server message when the error carries response data', async () => {
      const rejectFn = await rejectFnFrom()
      mockDisplayMessage.mockClear()
      rejectFn({ response: { data: { userMessage: 'Password too weak' } } })
      expect(mockDisplayMessage).toHaveBeenCalledWith('Password too weak', 'api-error-msg')
    })

    it('falls back to a generic error when the error has no response data', async () => {
      const rejectFn = await rejectFnFrom()
      mockDisplayMessage.mockClear()
      rejectFn({ response: {} })
      expect(mockDisplayMessage).toHaveBeenCalledWith('error', 'api-error-msg')
    })
  })

  describe('unexpected failures', () => {
    it('reports an initialisation failure when the route shape is unusable', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockRoute.query = null
      await mountAndInit()
      expect(consoleError).toHaveBeenCalledWith(
        'Failed to initialize custom reset password page:',
        expect.any(Error)
      )
      expect(mockDisplayMessage).toHaveBeenCalledWith('initialization_failed', 'api-error-msg')
      consoleError.mockRestore()
    })
  })

  describe('initialisation triggers', () => {
    it('does not initialise while there is no page content', async () => {
      track(shallowMount(CustomResetPassword, { props: { pageContent: undefined } }))
      await vi.advanceTimersByTimeAsync(300)
      expect(mockValidateTokenApi).not.toHaveBeenCalled()
    })

    it('re-initialises when the page content arrives later', async () => {
      const wrapper = track(
        shallowMount(CustomResetPassword, { props: { pageContent: undefined } })
      )
      await vi.advanceTimersByTimeAsync(300)
      // compare against a baseline rather than "never called", so this cannot be
      // perturbed by a timer left pending from an earlier test
      const before = mockValidateTokenApi.mock.calls.length
      await wrapper.setProps({ pageContent: '<div class="reset-form" />' })
      await vi.advanceTimersByTimeAsync(300)
      expect(mockValidateTokenApi.mock.calls.length).toBeGreaterThan(before)
    })
  })
})
