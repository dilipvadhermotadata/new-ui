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
  name: 'auth.change-password-for-requester',
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

const mockAuthToken = vi.hoisted(() => ({
  value: btoa(JSON.stringify({ access_token: 'mock-token' })),
}))
const mockSetTwoFactorAuthToken = vi.hoisted(() => vi.fn())

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    get twoFactorAuthToken() {
      return mockAuthToken.value
    },
    setToken: vi.fn(),
    setTwoFactorAuthToken: mockSetTwoFactorAuthToken,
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

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

const mockSuccessNotification = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: mockSuccessNotification,
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@/modules/auth/auth-api', () => ({
  changePasswordForRequesteApi: vi.fn().mockResolvedValue({}),
}))

const mockDisplayMessage = vi.hoisted(() => vi.fn())
const mockFormSubmit = vi.hoisted(() => vi.fn())

vi.mock('@/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: { API_ERROR_MSG: 'api-error-msg' },
  displayMessage: mockDisplayMessage,
  onChangePasswordForRequesterFormSubmit: (...args) => mockFormSubmit(...args),
}))

// same resolved module as '@/js/static-page-script' above — must share the spies,
// otherwise this factory silently overrides the first one
vi.mock('@src/js/static-page-script', () => ({
  QUERY_STRING_TEXT: 'isStaticPage',
  elementIDs: { API_ERROR_MSG: 'api-error-msg' },
  displayMessage: mockDisplayMessage,
  onChangePasswordForRequesterFormSubmit: (...args) => mockFormSubmit(...args),
}))

import CustomChangePasswordForRequester from '../../change-password-for-requester/custom-change-password-for-requester.vue'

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

describe('CustomChangePasswordForRequester.vue', () => {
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
      shallowMount(CustomChangePasswordForRequester, {
        props: {
          pageContent: '<div class="change-pw-form">Change Password</div>',
          ...props,
        },
      })
    )
  }

  it('renders with pageContent prop via v-html', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('<div class="change-pw-form">Change Password</div>')
  })

  it('renders without errors when pageContent is undefined', () => {
    const wrapper = keep(shallowMount(CustomChangePasswordForRequester))
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts without throwing errors', () => {
    expect(() => createWrapper()).not.toThrow()
  })

  it('accepts pageContent as a String prop', () => {
    const wrapper = createWrapper({
      pageContent: '<p>Change your password</p>',
    })
    expect(wrapper.html()).toContain('<p>Change your password</p>')
  })

  it('renders raw HTML content correctly via v-html', () => {
    const htmlContent =
      '<form id="changePwForm"><input type="password" /><button>Change</button></form>'
    const wrapper = createWrapper({ pageContent: htmlContent })
    expect(wrapper.html()).toContain('id="changePwForm"')
    expect(wrapper.html()).toContain('<button>Change</button>')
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

  it('decodes twoFactorAuthToken from authStore on mount', () => {
    const wrapper = createWrapper()
    // Component should access authStore.twoFactorAuthToken and decode it
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes custom page when pageContent is provided', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })
})

// initializeCustomPage runs entirely inside setTimeout(2000), and the pageContent
// watcher defers it a further 100ms — no existing test advances timers, so none of
// that body was ever executed.
describe('CustomChangePasswordForRequester — deferred page initialisation', () => {
  const validToken = () => btoa(JSON.stringify({ access_token: 'tok-abc' }))

  const mounted = []

  const track = (w) => {
    mounted.push(w)
    keep(w)
    return w
  }

  const mountAndInit = async (props = {}) => {
    const wrapper = shallowMount(CustomChangePasswordForRequester, {
      props: { pageContent: '<div class="change-pw-form" />', ...props },
    })
    // the watcher fires immediate -> 100ms -> initializeCustomPage -> 2000ms body
    await vi.advanceTimersByTimeAsync(100)
    await vi.advanceTimersByTimeAsync(2000)
    return track(wrapper)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    mockAuthToken.value = validToken()
    mockFormSubmit.mockResolvedValue({})
  })

  afterEach(() => {
    // unmount every component this block created — a wrapper left alive keeps its
    // watcher and pending timers, which then fire inside the next test
    unmountAll()
    // discard anything still pending so a deferred init cannot fire inside the next test
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  describe('token handling', () => {
    it('submits the change-password form with the decoded access token', async () => {
      await mountAndInit()
      expect(mockFormSubmit).toHaveBeenCalled()
      const [api, rejectFn, accessToken] = mockFormSubmit.mock.calls[0]
      expect(typeof api).toBe('function')
      expect(typeof rejectFn).toBe('function')
      expect(accessToken).toBe('tok-abc')
    })

    it('does not submit when the auth store holds no token', async () => {
      mockAuthToken.value = null
      await mountAndInit()
      expect(mockFormSubmit).not.toHaveBeenCalled()
    })

    it('does not submit when the decoded token is an empty object', async () => {
      mockAuthToken.value = btoa(JSON.stringify({}))
      await mountAndInit()
      expect(mockFormSubmit).not.toHaveBeenCalled()
    })

    it('swallows an undecodable token without throwing', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockAuthToken.value = 'not-valid-base64-json'
      await expect(mountAndInit()).resolves.toBeDefined()
      expect(mockFormSubmit).not.toHaveBeenCalled()
      expect(consoleError).toHaveBeenCalledWith('Token parsing error:', expect.any(Error))
      consoleError.mockRestore()
    })
  })

  describe('successful change', () => {
    it('clears the stored token and confirms success', async () => {
      await mountAndInit()
      await vi.advanceTimersByTimeAsync(0)
      expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
      expect(mockSuccessNotification).toHaveBeenCalledWith({
        message: 'success',
        description: 'password_reset_success',
      })
    })

    it('returns the user to the login page after a short delay', async () => {
      await mountAndInit()
      await vi.advanceTimersByTimeAsync(0)
      expect(mockRouter.push).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(300)
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
    })

    it('does not reject when the submit promise fails', async () => {
      mockFormSubmit.mockRejectedValue(new Error('server said no'))
      await expect(mountAndInit()).resolves.toBeDefined()
      await vi.advanceTimersByTimeAsync(0)
      expect(mockSetTwoFactorAuthToken).not.toHaveBeenCalled()
      expect(mockRouter.push).not.toHaveBeenCalled()
    })
  })

  describe('rejection handler', () => {
    const rejectFnFrom = async () => {
      await mountAndInit()
      return mockFormSubmit.mock.calls[0][1]
    }

    it('surfaces the server message when the error carries response data', async () => {
      const rejectFn = await rejectFnFrom()
      mockDisplayMessage.mockClear()
      rejectFn({ response: { data: { userMessage: 'Password too weak' } } })
      expect(mockDisplayMessage).toHaveBeenCalledWith('Password too weak', 'api-error-msg')
    })

    it('falls back to a generic error when the error has no response', async () => {
      const rejectFn = await rejectFnFrom()
      mockDisplayMessage.mockClear()
      rejectFn(new Error('network down'))
      expect(mockDisplayMessage).toHaveBeenCalledWith('error', 'api-error-msg')
    })

    it('falls back to a generic error when the response has no data', async () => {
      const rejectFn = await rejectFnFrom()
      mockDisplayMessage.mockClear()
      rejectFn({ response: {} })
      expect(mockDisplayMessage).toHaveBeenCalledWith('error', 'api-error-msg')
    })
  })

  describe('initialisation triggers', () => {
    it('does not initialise while there is no page content', async () => {
      track(shallowMount(CustomChangePasswordForRequester, { props: { pageContent: undefined } }))
      await vi.advanceTimersByTimeAsync(2100)
      expect(mockFormSubmit).not.toHaveBeenCalled()
    })

    it('re-initialises when the page content arrives later', async () => {
      const wrapper = track(
        shallowMount(CustomChangePasswordForRequester, { props: { pageContent: undefined } })
      )
      await vi.advanceTimersByTimeAsync(2100)
      // compare against a baseline rather than "never called", so this cannot be
      // perturbed by a timer left pending from an earlier test
      const before = mockFormSubmit.mock.calls.length

      await wrapper.setProps({ pageContent: '<div class="change-pw-form" />' })
      await vi.advanceTimersByTimeAsync(100)
      await vi.advanceTimersByTimeAsync(2000)
      expect(mockFormSubmit.mock.calls.length).toBeGreaterThan(before)
    })
  })
})
