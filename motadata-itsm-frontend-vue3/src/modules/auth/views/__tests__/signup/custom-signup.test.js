import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { computed, nextTick } from 'vue'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}))

// Helper / composable mock fns. Hoisted so they can be referenced inside the
// vi.mock factories (which are themselves hoisted to the top of the module).
const h = vi.hoisted(() => ({
  fetchUserSecurityConfigs: vi.fn(),
  fetchConfigs: vi.fn(),
  fetchTenantPreferences: vi.fn(),
  tenantPrefrences: { value: { showPassword: false } },
  successNotification: vi.fn(),
  errorNotification: vi.fn(),
  getRoute: vi.fn((n) => ({ name: n })),
  getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  // static-page-script interactions
  onRequesterSelfSignupFormSubmit: vi.fn(),
  showFormItems: vi.fn(),
  hideFormItems: vi.fn(),
  onElementClick: vi.fn(),
  createCaptchaImage: vi.fn(),
  onRefreshButtonClick: vi.fn(),
  // captcha
  gerateCaptchaApi: vi.fn(),
  isCaptchaEnabled: vi.fn(),
  load: vi.fn(),
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: h.getRoute,
    getModuleRoute: h.getModuleRoute,
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: h.successNotification,
    errorNotification: h.errorNotification,
  }),
}))

vi.mock('@state/user-security-config/helpers', () => ({
  useUserSecurityConfigMethods: () => ({
    fetchUserSecurityConfigs: h.fetchUserSecurityConfigs,
  }),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigMethods: () => ({
    fetchConfigs: h.fetchConfigs,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: computed(() => h.tenantPrefrences.value),
  }),
  usePreferenceMethods: () => ({
    fetchTenantPreferences: h.fetchTenantPreferences,
  }),
}))

vi.mock('@modules/auth/auth-api', () => ({
  registerApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@components/captcha/api', () => ({
  gerateCaptchaApi: (id) => h.gerateCaptchaApi(id),
}))

vi.mock('@components/captcha/utils', () => ({
  isCaptchaEnabled: (config, action) => h.isCaptchaEnabled(config, action),
}))

vi.mock('recaptcha-v3', () => ({
  load: (...args) => h.load(...args),
}))

vi.mock('@/js/static-page-script', () => ({
  elementIDs: {
    PASSWORD: 'password',
    CONFIRM_PASSWORD: 'confirm_password',
    CAPTCHA: 'captcha',
    REFRESH_BTN: 'refresh_btn',
    CANCEL_BUTTON: 'cancel_btn',
  },
  onRequesterSelfSignupFormSubmit: (...args) => h.onRequesterSelfSignupFormSubmit(...args),
  showFormItems: (...args) => h.showFormItems(...args),
  hideFormItems: (...args) => h.hideFormItems(...args),
  onElementClick: (...args) => h.onElementClick(...args),
  createCaptchaImage: (...args) => h.createCaptchaImage(...args),
  onRefreshButtonClick: (...args) => h.onRefreshButtonClick(...args),
}))

import CustomSignup from '../../signup/custom-signup.vue'

// ── Test suite ──────────────────────────────────────────────────────────────

describe('CustomSignup.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()

    // Default happy-path resolutions.
    h.tenantPrefrences.value = { showPassword: false }
    h.fetchUserSecurityConfigs.mockResolvedValue({ captchaType: 'offline' })
    h.fetchConfigs.mockResolvedValue({ allowSelfRegistration: true })
    h.fetchTenantPreferences.mockResolvedValue({})
    h.isCaptchaEnabled.mockReturnValue(false)
    h.gerateCaptchaApi.mockResolvedValue({ captchaImage: 'imgdata', token: 'tok' })
    // The real onRefreshButtonClick resolves only when the refresh button is
    // actually clicked. Returning a never-settling promise mirrors that and
    // avoids the recursive generateCaptcha() loop its .then() would otherwise
    // trigger (which exhausts the worker heap).
    h.onRefreshButtonClick.mockReturnValue(new Promise(() => {}))
    h.onElementClick.mockResolvedValue(undefined)
    h.onRequesterSelfSignupFormSubmit.mockResolvedValue({ email: 'e@e.com' })
    h.load.mockResolvedValue({
      showBadge: vi.fn(),
      hideBadge: vi.fn(),
      execute: vi.fn().mockResolvedValue('online-token'),
    })
  })

  const createWrapper = (props = {}) => {
    return shallowMount(CustomSignup, {
      props: {
        pageContent: '<div class="signup-form">Signup Form</div>',
        ...props,
      },
    })
  }

  // ── Rendering ─────────────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders pageContent via v-html inside the custom-signup wrapper', () => {
      const wrapper = createWrapper()
      expect(wrapper.find('.custom-signup').exists()).toBe(true)
      expect(wrapper.html()).toContain('<div class="signup-form">Signup Form</div>')
    })

    it('renders without errors when pageContent is undefined', () => {
      const wrapper = shallowMount(CustomSignup)
      expect(wrapper.exists()).toBe(true)
      expect(wrapper.find('.custom-signup').exists()).toBe(true)
    })

    it('mounts without throwing errors', () => {
      expect(() => createWrapper()).not.toThrow()
    })

    it('updates the rendered HTML when pageContent prop changes', async () => {
      const wrapper = createWrapper({ pageContent: '<div>Initial</div>' })
      expect(wrapper.html()).toContain('Initial')
      await wrapper.setProps({ pageContent: '<div>Updated</div>' })
      await nextTick()
      expect(wrapper.html()).toContain('Updated')
    })
  })

  // ── Setup-time data fetching ────────────────────────────────────────────────

  describe('initial data fetching', () => {
    it('fetches tenant preferences and support portal config on setup', () => {
      createWrapper()
      expect(h.fetchTenantPreferences).toHaveBeenCalled()
      expect(h.fetchConfigs).toHaveBeenCalled()
    })

    it('redirects to the support portal when self registration is disabled', async () => {
      h.fetchConfigs.mockResolvedValue({ allowSelfRegistration: false })
      createWrapper()
      await flushPromises()
      expect(h.getModuleRoute).toHaveBeenCalledWith('support-portal')
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('does not redirect when self registration is allowed', async () => {
      // The cancel-button handler legitimately wires a support-portal redirect;
      // keep onElementClick pending so only the config-check path is asserted.
      h.onElementClick.mockReturnValue(new Promise(() => {}))
      createWrapper()
      await flushPromises()
      expect(mockRouter.push).not.toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('shows an error notification when fetching the support portal config fails', async () => {
      h.fetchConfigs.mockRejectedValue({ response: { data: { userMessage: 'config boom' } } })
      createWrapper()
      await flushPromises()
      expect(h.errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'config boom' })
      )
    })

    it('shows an error notification when fetching tenant preferences fails', async () => {
      h.fetchTenantPreferences.mockRejectedValue({
        response: { data: { userMessage: 'pref boom' } },
      })
      createWrapper()
      await flushPromises()
      expect(h.errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'pref boom' })
      )
    })

    it('does not throw when a setup-time fetch rejects without a response payload', async () => {
      h.fetchConfigs.mockRejectedValue(new Error('network down'))
      h.fetchTenantPreferences.mockRejectedValue(new Error('network down'))
      const wrapper = createWrapper()
      await expect(flushPromises()).resolves.not.toThrow()
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── Captcha branching on mount ──────────────────────────────────────────────

  describe('captcha initialization on mount', () => {
    it('fetches the user security config (captcha config) on mount', async () => {
      createWrapper()
      await flushPromises()
      expect(h.fetchUserSecurityConfigs).toHaveBeenCalled()
    })

    it('hides captcha elements when captcha is disabled', async () => {
      h.isCaptchaEnabled.mockReturnValue(false)
      createWrapper()
      await flushPromises()
      expect(h.hideFormItems).toHaveBeenCalledWith(['captcha', 'refresh_btn'])
      expect(h.gerateCaptchaApi).not.toHaveBeenCalled()
    })

    it('generates an offline captcha image when offline captcha is enabled', async () => {
      h.isCaptchaEnabled.mockReturnValue(true)
      h.fetchUserSecurityConfigs.mockResolvedValue({ captchaType: 'offline' })
      createWrapper()
      await flushPromises()
      expect(h.gerateCaptchaApi).toHaveBeenCalled()
      expect(h.createCaptchaImage).toHaveBeenCalledWith('data:image/png;base64,imgdata')
    })

    it('loads reCAPTCHA and hides offline captcha elements for online captcha', async () => {
      h.isCaptchaEnabled.mockReturnValue(true)
      h.fetchUserSecurityConfigs.mockResolvedValue({
        captchaType: 'online',
        site: 'site-key',
      })
      createWrapper()
      await flushPromises()
      expect(h.load).toHaveBeenCalledWith('site-key', expect.any(Object))
      expect(h.hideFormItems).toHaveBeenCalledWith(['captcha', 'refresh_btn'])
      expect(h.gerateCaptchaApi).not.toHaveBeenCalled()
    })

    it('hides captcha elements and notifies when the captcha config fetch fails', async () => {
      h.fetchUserSecurityConfigs.mockRejectedValue({
        response: { data: { userMessage: 'captcha boom' } },
      })
      createWrapper()
      await flushPromises()
      expect(h.hideFormItems).toHaveBeenCalledWith(['captcha', 'refresh_btn'])
      expect(h.errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'captcha boom' })
      )
    })
  })

  // ── Submit wiring (rewalkSubmitFunction) ────────────────────────────────────
  //
  // rewalkSubmitFunction awaits nextTick() (to let the v-html form patch into
  // the DOM) before wiring handlers. nextTick resolves on the microtask queue,
  // so flushPromises() alone drains it alongside the setup-fetch promises.

  describe('form submission wiring', () => {
    const mountAndRunRewalk = async () => {
      const wrapper = createWrapper()
      await flushPromises()
      return wrapper
    }

    it('wires up the self-signup submit handler after nextTick', async () => {
      await mountAndRunRewalk()
      expect(h.onRequesterSelfSignupFormSubmit).toHaveBeenCalled()
      expect(h.onElementClick).toHaveBeenCalledWith('cancel_btn')
    })

    it('shows the password fields when the tenant preference enables passwords', async () => {
      h.tenantPrefrences.value = { showPassword: true }
      await mountAndRunRewalk()
      expect(h.showFormItems).toHaveBeenCalledWith(['password', 'confirm_password'])
    })

    it('does not show the password fields when passwords are disabled', async () => {
      h.tenantPrefrences.value = { showPassword: false }
      await mountAndRunRewalk()
      expect(h.showFormItems).not.toHaveBeenCalled()
    })

    it('shows a success notification and redirects to login on successful registration', async () => {
      h.onRequesterSelfSignupFormSubmit.mockResolvedValue({ email: 'user@test.com' })
      await mountAndRunRewalk()
      expect(h.successNotification).toHaveBeenCalled()
      expect(h.getRoute).toHaveBeenCalledWith('login')
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'login' })
    })

    it('redirects to the support portal when the cancel button is clicked', async () => {
      await mountAndRunRewalk()
      expect(h.getModuleRoute).toHaveBeenCalledWith('support-portal')
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'support-portal' })
    })
  })

  // ── Lifecycle cleanup ───────────────────────────────────────────────────────

  describe('cleanup', () => {
    it('hides the reCAPTCHA badge on unmount when an instance exists', async () => {
      const hideBadge = vi.fn()
      h.isCaptchaEnabled.mockReturnValue(true)
      h.fetchUserSecurityConfigs.mockResolvedValue({
        captchaType: 'online',
        site: 'site-key',
      })
      h.load.mockResolvedValue({
        showBadge: vi.fn(),
        hideBadge,
        execute: vi.fn().mockResolvedValue('online-token'),
      })
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.unmount()
      expect(hideBadge).toHaveBeenCalled()
    })

    it('does not throw on unmount when no reCAPTCHA instance was created', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      expect(() => wrapper.unmount()).not.toThrow()
    })
  })
})
