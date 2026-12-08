import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))

const fakeTokenJson = { access_token: 'fake-mfa-token' }
const fakeEncryptedToken = btoa(JSON.stringify(fakeTokenJson))

const mockValidateMultiFactorAuthApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockGetEmailTwoFactorAuthApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ userMessage: 'OTP sent' })
)
const mockSetToken = vi.hoisted(() => vi.fn())
const mockChangeLoginType = vi.hoisted(() => vi.fn())
const mockSetTwoFactorAuthToken = vi.hoisted(() => vi.fn())
const mockRefreshUser = vi.hoisted(() => vi.fn().mockResolvedValue(null))
const mockLogout = vi.hoisted(() => vi.fn())
const mockFetchPreferences = vi.hoisted(() => vi.fn().mockResolvedValue({ isSetupCompleted: true }))
const mockFetchConfigs = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

const mockBranding = vi.hoisted(() => ({
  value: {
    name: 'Test Portal',
    loginScreenPreference: 'combined_login_screen',
    pagesCustomization: [],
  },
}))
const mockLogo = vi.hoisted(() => ({ value: '/images/default-logo.png' }))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    get branding() {
      return mockBranding.value
    },
    get logo() {
      return mockLogo.value
    },
  }),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({}),
  useSupportPortalConfigMethods: () => ({
    fetchConfigs: mockFetchConfigs,
  }),
}))

const mockAuthTokenOverride = vi.hoisted(() => ({ value: null }))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    twoFactorAuthToken: {
      get value() {
        return mockAuthTokenOverride.value
      },
    },
    branding: { value: {} },
  }),
  useAuthMethods: () => ({
    setToken: mockSetToken,
    changeLoginType: mockChangeLoginType,
    setTwoFactorAuthToken: mockSetTwoFactorAuthToken,
    refreshUser: mockRefreshUser,
    logout: mockLogout,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchPreferences: mockFetchPreferences,
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@composables/useCurrentModule', () => ({
  useCurrentModule: () => ({ value: 'auth' }),
}))

vi.mock('@composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((m) => ({ name: m })),
  }),
}))

vi.mock('@src/modules/auth/auth-api', () => ({
  validateMultiFactorAuthApi: mockValidateMultiFactorAuthApi,
  getEmailTwoFactorAuthApi: mockGetEmailTwoFactorAuthApi,
}))

const mockIsUserConsentRequired = vi.hoisted(() => vi.fn())

vi.mock('@modules/auth/user-consent-guard', () => ({
  isUserConsentRequired: (...args) => mockIsUserConsentRequired(...args),
}))

vi.mock('@src/modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'alwaysVisible'],
  },
}))

import SystemMultiFactorAuthLogin from '../../two-factor-auth-login/system-multi-factor-auth-login.vue'

const globalStubs = {
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'disabled'],
  },
  MIcon: { template: '<i />', props: ['name', 'size'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'banner'],
  },
  MDivider: { template: '<hr />' },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoAnchorLink: { template: '<a @click="$emit(\'click\')"><slot /></a>' },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
  FlotoConfirmModal: {
    template:
      '<div v-if="modelValue" class="confirm-modal"><slot name="icon" /><slot name="message" /><button class="confirm-btn" @click="$emit(\'confirm\')">Confirm</button></div>',
    props: ['modelValue', 'preventAutoCloseOnConfirm', 'processing'],
  },
  PasswordInput: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'alwaysVisible'],
  },
  Background: { template: '<div />' },
}

const mountComponent = () => {
  return mount(SystemMultiFactorAuthLogin, {
    global: { stubs: globalStubs },
  })
}

describe('SystemMultiFactorAuthLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockAuthTokenOverride.value = fakeEncryptedToken
    mockValidateMultiFactorAuthApi.mockResolvedValue({})
    mockRefreshUser.mockResolvedValue(null)
    mockIsUserConsentRequired.mockResolvedValue(false)
    mockBranding.value = {
      name: 'Test Portal',
      loginScreenPreference: 'combined_login_screen',
      pagesCustomization: [],
    }
    mockLogo.value = '/images/default-logo.png'
  })

  it('renders without errors', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('displays Two-factor Authentication heading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('Two-factor Authentication')
  })

  it('fetches configs on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetchConfigs).toHaveBeenCalled()
  })

  it('calls validateMultiFactorAuthApi on form submit with code', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = '123456'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockValidateMultiFactorAuthApi).toHaveBeenCalledWith('fake-mfa-token', '123456')
  })

  it('stores the validated token bundle, not the challenge, after MFA verification', async () => {
    const bundle = { access_token: 'real-jwt', refresh_token: 'REF', expires_in: 3600 }
    mockValidateMultiFactorAuthApi.mockResolvedValueOnce(bundle)
    mockRefreshUser.mockResolvedValueOnce({ userType: 'technician' })
    mockFetchPreferences.mockResolvedValueOnce({ isSetupCompleted: true })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = '123456'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockSetToken).toHaveBeenCalledWith(bundle)
    expect(mockSetToken).not.toHaveBeenCalledWith(fakeTokenJson)
    expect(mockChangeLoginType).toHaveBeenCalledWith('technician')
    expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
  })

  it('redirects to dashboard for technician user after MFA', async () => {
    mockValidateMultiFactorAuthApi.mockResolvedValueOnce({})
    mockRefreshUser.mockResolvedValueOnce({ userType: 'technician' })
    mockFetchPreferences.mockResolvedValueOnce({ isSetupCompleted: true })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = '123456'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('redirects to login on 401 error', async () => {
    mockValidateMultiFactorAuthApi.mockRejectedValueOnce({
      response: { status: 401 },
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = '123456'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('does not call API when password is empty', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.password = ''
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockValidateMultiFactorAuthApi).not.toHaveBeenCalled()
  })

  it('shows confirm modal on reset trigger', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.showModal).toBe(false)
    wrapper.vm.showModal = true
    await flushPromises()

    expect(wrapper.find('.confirm-modal').exists()).toBe(true)
  })

  it('displays invalid_credentials alert when authError is set', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.authError = true
    await flushPromises()

    expect(wrapper.text()).toContain('invalid_credentials')
  })
})

// handleVarify's post-login redirect matrix, the 2FA reset flow and getErrorMessage
// were entirely unexercised — refreshUser resolved to null in every existing test.
describe('SystemMultiFactorAuthLogin — verification, redirects and 2FA reset', () => {
  const technician = { id: 1, userType: 'technician', superAdminRole: false }

  const verify = async (wrapper, password = '123456') => {
    const state = wrapper.vm.$.setupState
    state.password = password
    await state.handleVarify()
    await flushPromises()
    return state
  }

  const mountAndVerify = async (opts = {}) => {
    const {
      user = technician,
      query = {},
      preference = { isSetupCompleted: true },
      loginScreenPreference = 'combined_login_screen',
      consentRequired = false,
    } = opts
    mockRoute.query = query
    mockBranding.value = { name: 'Test Portal', loginScreenPreference, pagesCustomization: [] }
    mockRefreshUser.mockResolvedValue(user)
    mockFetchPreferences.mockResolvedValue(preference)
    mockIsUserConsentRequired.mockResolvedValue(consentRequired)
    const wrapper = mountComponent()
    await flushPromises()
    await verify(wrapper)
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockAuthTokenOverride.value = fakeEncryptedToken
    mockValidateMultiFactorAuthApi.mockResolvedValue({ access_token: 'real-token' })
    mockRefreshUser.mockResolvedValue(technician)
    mockFetchPreferences.mockResolvedValue({ isSetupCompleted: true })
    mockIsUserConsentRequired.mockResolvedValue(false)
    mockGetEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'OTP sent' })
    mockBranding.value = {
      name: 'Test Portal',
      loginScreenPreference: 'combined_login_screen',
      pagesCustomization: [],
    }
    mockLogo.value = '/images/default-logo.png'
  })

  describe('branding fallbacks', () => {
    it('falls back to the default branding when the store has none', async () => {
      mockBranding.value = null
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.$.setupState.branding).toMatchObject({
        name: 'ITSM Portal',
        loginScreenPreference: 'combined_login_screen',
      })
    })

    it('falls back to the default logo when the store has none', async () => {
      mockLogo.value = null
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.$.setupState.companyLogo).toBe('/images/default-logo.png')
    })
  })

  describe('code submission', () => {
    it('does nothing without an entered code', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      await verify(wrapper, '')
      expect(mockValidateMultiFactorAuthApi).not.toHaveBeenCalled()
    })

    it('validates the code against the challenge token', async () => {
      await mountAndVerify()
      expect(mockValidateMultiFactorAuthApi).toHaveBeenCalledWith('fake-mfa-token', '123456')
    })

    it('stores the returned token bundle and clears the challenge token', async () => {
      await mountAndVerify()
      expect(mockSetToken).toHaveBeenCalledWith({ access_token: 'real-token' })
      expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
    })

    it('records a technician login by default', async () => {
      await mountAndVerify()
      expect(mockChangeLoginType).toHaveBeenCalledWith('technician')
    })

    it('records a support-portal login when arriving from the portal', async () => {
      await mountAndVerify({ query: { portal: 'true' } })
      expect(mockChangeLoginType).toHaveBeenCalledWith('support-portal')
    })

    it('flags an auth error when the user cannot be loaded', async () => {
      const wrapper = await mountAndVerify({ user: null })
      expect(wrapper.vm.$.setupState.authError).toBe(true)
    })
  })

  describe('portal guard', () => {
    it('logs a requester straight back out of the technician login', async () => {
      const wrapper = await mountAndVerify({
        user: { id: 2, userType: 'requester' },
        query: {},
      })
      expect(mockLogout).toHaveBeenCalledTimes(1)
      expect(wrapper.vm.$.setupState.authError).toBe(true)
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('lets a requester through when the login is for the portal', async () => {
      await mountAndVerify({
        user: { id: 2, userType: 'requester' },
        query: { portal: 'true' },
        loginScreenPreference: 'single_login_screen',
      })
      expect(mockLogout).not.toHaveBeenCalled()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
    })
  })

  describe('consent gate', () => {
    it('diverts to the consent screen before any dashboard redirect', async () => {
      await mountAndVerify({ consentRequired: true })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'auth.user-consent' })
      expect(mockFetchPreferences).not.toHaveBeenCalled()
    })
  })

  describe('redirect matrix', () => {
    it('returns to the originally requested page', async () => {
      await mountAndVerify({ query: { redirectFrom: '/tickets/9' } })
      expect(mockRouter.replace).toHaveBeenCalledWith('/tickets/9')
    })

    it('sends a super admin to product setup instead of the requested page', async () => {
      await mountAndVerify({
        user: { ...technician, superAdminRole: true },
        query: { redirectFrom: '/tickets/9' },
        preference: { isSetupCompleted: false },
      })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'product-setup' })
      expect(mockRouter.replace).not.toHaveBeenCalledWith('/tickets/9')
    })

    it('sends a requester to the portal on a single login screen', async () => {
      await mountAndVerify({
        user: { id: 3, userType: 'requester' },
        query: { portal: 'true' },
        loginScreenPreference: 'single_login_screen',
      })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('sends a technician to the dashboard on a single login screen', async () => {
      await mountAndVerify({ loginScreenPreference: 'single_login_screen' })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('sends a super admin to product setup on a single login screen', async () => {
      await mountAndVerify({
        user: { ...technician, superAdminRole: true },
        loginScreenPreference: 'single_login_screen',
        preference: { isSetupCompleted: false },
      })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'product-setup' })
    })

    it('sends a portal login to the portal on a separate login screen', async () => {
      await mountAndVerify({
        user: { id: 3, userType: 'requester' },
        query: { portal: 'true' },
        loginScreenPreference: 'separate_login_screen',
      })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
    })

    it('sends a technician to the dashboard on a separate login screen', async () => {
      await mountAndVerify({ loginScreenPreference: 'separate_login_screen' })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('sends a super admin to product setup on a separate login screen', async () => {
      await mountAndVerify({
        user: { ...technician, superAdminRole: true },
        loginScreenPreference: 'separate_login_screen',
        preference: { isSetupCompleted: false },
      })
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'product-setup' })
    })
  })

  describe('validation failures', () => {
    it('returns to the login page when the challenge token is rejected', async () => {
      mockValidateMultiFactorAuthApi.mockRejectedValue({ response: { status: 401 } })
      const wrapper = mountComponent()
      await flushPromises()
      const state = await verify(wrapper)
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
      expect(state.inProgress).toBe(true)
    })

    it('clears the in-progress flag on any other failure', async () => {
      mockValidateMultiFactorAuthApi.mockRejectedValue({ response: { status: 500 } })
      const wrapper = mountComponent()
      await flushPromises()
      const state = await verify(wrapper)
      expect(mockRouter.push).not.toHaveBeenCalled()
      expect(state.inProgress).toBe(false)
    })

    it('clears the in-progress flag when the error has no response', async () => {
      mockValidateMultiFactorAuthApi.mockRejectedValue(new Error('offline'))
      const wrapper = mountComponent()
      await flushPromises()
      const state = await verify(wrapper)
      expect(state.inProgress).toBe(false)
    })
  })

  describe('two-factor reset', () => {
    const openAndConfirm = async (wrapper) => {
      const state = wrapper.vm.$.setupState
      state.handleResetTrigger()
      expect(state.showModal).toBe(true)
      await state.handleConfirmAction()
      await flushPromises()
      return state
    }

    it('requests a reset and forwards the server message', async () => {
      mockRoute.query = { redirectFrom: '/tickets/1', portal: 'true' }
      mockGetEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'Reset email sent' })
      const wrapper = mountComponent()
      await flushPromises()
      await openAndConfirm(wrapper)
      expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('fake-mfa-token', true)
      expect(mockRouter.push).toHaveBeenCalledWith({
        name: 'auth.mfa-reset',
        query: {
          portal: 'true',
          message: 'Reset email sent',
          redirectFrom: '/tickets/1',
        },
      })
    })

    it('passes a warning message through when the server sends one', async () => {
      mockGetEmailTwoFactorAuthApi.mockResolvedValue({
        userMessage: 'Reset email sent',
        warningMessage: 'Last attempt',
      })
      const wrapper = mountComponent()
      await flushPromises()
      await openAndConfirm(wrapper)
      expect(mockRouter.push.mock.calls[0][0].query).toMatchObject({ w_message: 'Last attempt' })
    })

    it('closes the modal and surfaces the error when the reset fails', async () => {
      mockGetEmailTwoFactorAuthApi.mockRejectedValue({
        response: { data: { error_description: 'Too many attempts' } },
      })
      const wrapper = mountComponent()
      await flushPromises()
      const state = await openAndConfirm(wrapper)
      expect(state.authError).toBe('Too many attempts')
      expect(state.showModal).toBe(false)
      expect(state.confirmProcessing).toBe(false)
    })

    it('does nothing when the challenge token carries no access token', async () => {
      mockAuthTokenOverride.value = btoa(JSON.stringify({}))
      const wrapper = mountComponent()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      state.handleResetTrigger()
      await state.handleConfirmAction()
      await flushPromises()
      expect(mockGetEmailTwoFactorAuthApi).not.toHaveBeenCalled()
    })
  })

  describe('getErrorMessage', () => {
    it.each([
      ['an error_description', { response: { data: { error_description: 'desc' } } }, 'desc'],
      ['a userMessage', { response: { data: { userMessage: 'user msg' } } }, 'user msg'],
      ['a plain message', new Error('boom'), 'boom'],
      ['nothing usable', {}, 'An unexpected error occurred. Please try again.'],
    ])('prefers %s', async (_label, error, expected) => {
      const wrapper = mountComponent()
      await flushPromises()
      expect(wrapper.vm.$.setupState.getErrorMessage(error)).toBe(expected)
    })
  })
})

describe('SystemMultiFactorAuthLogin — two-way bindings and unused computeds', () => {
  const bindingStubs = {
    ...globalStubs,
    PasswordInput: {
      name: 'PasswordInput',
      props: {
        modelValue: { default: '' },
        placeholder: { type: String, default: undefined },
        validationLabel: { type: String, default: undefined },
        rules: { type: String, default: undefined },
        alwaysVisible: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="password-input" />',
    },
    FlotoConfirmModal: {
      name: 'FlotoConfirmModal',
      props: {
        modelValue: { type: Boolean, default: false },
        preventAutoCloseOnConfirm: { type: Boolean, default: false },
        processing: { type: Boolean, default: false },
      },
      emits: ['update:modelValue', 'confirm'],
      template: '<div class="confirm-modal"><slot name="icon" /><slot name="message" /></div>',
    },
  }

  const mountWithBindings = () =>
    mount(SystemMultiFactorAuthLogin, { global: { stubs: bindingStubs } })

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockAuthTokenOverride.value = fakeEncryptedToken
    mockValidateMultiFactorAuthApi.mockResolvedValue({ access_token: 'real-token' })
    mockRefreshUser.mockResolvedValue(null)
    mockIsUserConsentRequired.mockResolvedValue(false)
    mockBranding.value = {
      name: 'Test Portal',
      loginScreenPreference: 'combined_login_screen',
      pagesCustomization: [],
    }
  })

  it('writes the entered code back from the password input', async () => {
    const wrapper = mountWithBindings()
    await flushPromises()
    const input = wrapper.findComponent({ name: 'PasswordInput' })
    expect(input.props('rules')).toBe('required')
    expect(input.props('alwaysVisible')).toBe(true)
    await input.vm.$emit('update:modelValue', '654321')
    expect(wrapper.vm.$.setupState.password).toBe('654321')
    expect(wrapper.findComponent({ name: 'PasswordInput' }).props('modelValue')).toBe('654321')
  })

  it('syncs the reset modal open state both ways', async () => {
    const wrapper = mountWithBindings()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleResetTrigger()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('modelValue')).toBe(true)
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('update:modelValue', false)
    expect(state.showModal).toBe(false)
  })

  it('triggers the reset when the modal confirms', async () => {
    mockGetEmailTwoFactorAuthApi.mockResolvedValue({ userMessage: 'sent' })
    const wrapper = mountWithBindings()
    await flushPromises()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await flushPromises()
    expect(mockGetEmailTwoFactorAuthApi).toHaveBeenCalledWith('fake-mfa-token', true)
  })

  // NOTE: companyLogo and homeRoute are declared but never referenced by this
  // component's template or script. Covered here so the file reports honestly;
  // reported as dead code alongside these tests.
  it('exposes a company logo computed that nothing renders', async () => {
    const wrapper = mountWithBindings()
    await flushPromises()
    expect(wrapper.vm.$.setupState.companyLogo).toBe('/images/default-logo.png')
  })

  it('exposes a home route computed that nothing renders', async () => {
    const wrapper = mountWithBindings()
    await flushPromises()
    expect(wrapper.vm.$.setupState.homeRoute).toBe('/')
  })
})
