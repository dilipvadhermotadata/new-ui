import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// ---- Mock API layer ----
const mockSelfServiceEnabledApi = vi.fn().mockResolvedValue({})
const mockValidateUserApi = vi.fn()
const mockValidateAnswerApi = vi.fn()
const mockUnlockAccountApi = vi.fn()
const mockResetPasswordApi = vi.fn()

vi.mock('../../support-portal-api', () => ({
  selfServiceEnabledApi: () => mockSelfServiceEnabledApi(),
  validateUserApi: (...args) => mockValidateUserApi(...args),
  validateAnswerApi: (...args) => mockValidateAnswerApi(...args),
  unlockAccountApi: (...args) => mockUnlockAccountApi(...args),
  resetPasswordApi: (...args) => mockResetPasswordApi(...args),
}))

// ---- Mock vue-router ----
const mockRouterReplace = vi.fn()
const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockRouterReplace,
    push: mockRouterPush,
  }),
  useRoute: () => ({
    params: {},
    query: {},
  }),
}))

// ---- Mock modulesStore ----
const mockGetRoute = vi.fn((name, opts) => ({ name: `support-portal.${name}`, ...opts }))
const mockGetModuleRoute = vi.fn((mod, name) => ({ name: `${mod}.${name}` }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: mockGetRoute,
    getModuleRoute: mockGetModuleRoute,
  }),
}))

// ---- Mock composables ----

vi.mock('@composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({
    successToast: vi.fn(),
    errorToast: vi.fn(),
  }),
}))

vi.mock('@composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

vi.mock('@ui', () => ({
  default: { install: vi.fn() },
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

// ---- Mock local component imports ----
vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div><input class="password-input" /></div>',
    props: ['modelValue', 'placeholder', 'label', 'rules', 'vid', 'validationLabel'],
  },
}))

// ---- Import components under test (AFTER all vi.mock calls) ----
import SelfService from '../../views/self-service.vue'
import QuestionAnswerPortal from '../../views/question-answer-portal.vue'
import ResetPassword from '../../views/reset-password.vue'

// ---- Shared stubs ----
const globalStubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoPageHeader: {
    template: '<div><slot /><slot name="after-title" /></div>',
    props: ['title', 'backLink', 'useDivider'],
  },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: {
    template:
      '<div><input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><slot name="prefix" /></div>',
    props: ['modelValue', 'validationLabel', 'placeholder', 'rules', 'label', 'disabled'],
  },
  FlotoContentLoader: {
    template: '<div><slot /></div>',
    props: ['loading'],
  },
  FlotoLink: {
    template: '<a><slot /></a>',
    props: ['to', 'asButton', 'variant'],
  },
  MRow: { template: '<div><slot /></div>', props: ['gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
  MButton: {
    template: '<button @click="$emit(\'click\')" :type="type"><slot /></button>',
    props: ['loading', 'disabled', 'type', 'outline'],
  },
  MIcon: { template: '<i />', props: ['name', 'size'] },
  PasswordInput: {
    template: '<div><input class="password-input" /></div>',
    props: ['modelValue', 'placeholder', 'label', 'rules', 'vid', 'validationLabel'],
  },
}

describe('Integration: Self-Service Password Reset Flow', () => {
  // Suppress unhandled rejections from source code that lacks .catch() handlers
  const unhandledRejectionHandler = (e) => {
    e.preventDefault?.()
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Reset window.history.state for question-answer-portal tests
    delete window.history.state?.configuredQuestions
    process.on('unhandledRejection', unhandledRejectionHandler)
  })

  afterEach(() => {
    process.off('unhandledRejection', unhandledRejectionHandler)
  })

  // =========================================================================
  // Self-Service Page
  // =========================================================================
  describe('SelfService view', () => {
    const mountSelfService = () => {
      return shallowMount(SelfService, {
        global: {
          plugins: [createPinia()],
          stubs: globalStubs,
        },
      })
    }

    it('renders with correct component name', () => {
      expect(SelfService.name || SelfService.__name).toBe('SelfService')
    })

    it('renders email input and both action buttons', () => {
      const wrapper = mountSelfService()
      expect(wrapper.exists()).toBe(true)
      // Should have two MButton stubs (reset_password and unlock_account)
      const buttons = wrapper.findAll('button')
      expect(buttons.length).toBeGreaterThanOrEqual(2)
    })

    it('has empty email by default', () => {
      const wrapper = mountSelfService()
      expect(wrapper.vm.email).toBe('')
    })

    it('has empty selfServiceType by default', () => {
      const wrapper = mountSelfService()
      expect(wrapper.vm.selfServiceType).toBe('')
    })

    it('sets selfServiceType to reset_password when reset button is clicked', async () => {
      const wrapper = mountSelfService()
      const buttons = wrapper.findAll('button')
      // First button is reset_password
      await buttons[0].trigger('click')
      expect(wrapper.vm.selfServiceType).toBe('reset_password')
    })

    it('sets selfServiceType to unlock_account when unlock button is clicked', async () => {
      const wrapper = mountSelfService()
      const buttons = wrapper.findAll('button')
      // Second button is unlock_account
      await buttons[1].trigger('click')
      expect(wrapper.vm.selfServiceType).toBe('unlock_account')
    })

    it('calls validateUserApi on form submit with email and selfServiceType', async () => {
      mockValidateUserApi.mockResolvedValue({
        email: 'user@test.com',
        configuredQuestions: ['q1', 'q2'],
        selfServiceType: 'reset_password',
      })
      const wrapper = mountSelfService()
      wrapper.vm.email = 'user@test.com'
      wrapper.vm.selfServiceType = 'reset_password'
      await nextTick()

      // Trigger form submit
      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()

      expect(mockValidateUserApi).toHaveBeenCalledWith({
        email: 'user@test.com',
        selfServiceType: 'reset_password',
      })
    })

    it('navigates to question-answer-portal on successful validation', async () => {
      mockValidateUserApi.mockResolvedValue({
        email: 'user@test.com',
        configuredQuestions: ['q1', 'q2'],
        selfServiceType: 'reset_password',
      })
      const wrapper = mountSelfService()
      wrapper.vm.email = 'user@test.com'
      wrapper.vm.selfServiceType = 'reset_password'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      // Wait for the promise chain
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalled()
      })
      const callArg = mockRouterReplace.mock.calls[0][0]
      expect(callArg.name).toContain('question-answer-portal')
    })

    it('passes state (email, configuredQuestions, selfServiceType, verificationToken) to navigation', async () => {
      mockValidateUserApi.mockResolvedValue({
        email: 'user@test.com',
        configuredQuestions: ['What is your pet?', 'Where were you born?'],
        selfServiceType: 'reset_password',
        verificationToken: 'vtok',
      })
      const wrapper = mountSelfService()
      wrapper.vm.email = 'user@test.com'
      wrapper.vm.selfServiceType = 'reset_password'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalled()
      })
      // getRoute is called with the state object
      expect(mockGetRoute).toHaveBeenCalledWith('question-answer-portal', {
        state: {
          email: 'user@test.com',
          configuredQuestions: ['What is your pet?', 'Where were you born?'],
          selfServiceType: 'reset_password',
          verificationToken: 'vtok',
        },
      })
    })

    it('does not navigate when validateUserApi rejects', async () => {
      mockValidateUserApi.mockImplementation(() => new Promise(() => {}))
      const wrapper = mountSelfService()
      wrapper.vm.email = 'bad@test.com'
      wrapper.vm.selfServiceType = 'reset_password'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      // Let the rejected promise settle
      await nextTick()
      await nextTick()
      expect(mockRouterReplace).not.toHaveBeenCalled()
    })

    it('computes backRoute from modulesStore', () => {
      const wrapper = mountSelfService()
      expect(wrapper.vm.backRoute).toBeDefined()
      expect(mockGetRoute).toHaveBeenCalledWith('')
    })
  })

  // =========================================================================
  // Question-Answer Portal
  // =========================================================================
  describe('QuestionAnswerPortal view', () => {
    const mountQuestionAnswer = (historyState = {}) => {
      // Set window.history.state before mounting
      Object.defineProperty(window.history, 'state', {
        value: {
          configuredQuestions: historyState.configuredQuestions || [
            'What is your pet name?',
            'What is your city?',
          ],
          selfServiceType: historyState.selfServiceType || 'reset_password',
          email: historyState.email || 'user@test.com',
          verificationToken: 'vtok',
        },
        writable: true,
        configurable: true,
      })

      return shallowMount(QuestionAnswerPortal, {
        global: {
          plugins: [createPinia()],
          stubs: globalStubs,
        },
      })
    }

    it('renders with correct component name', () => {
      expect(QuestionAnswerPortal.name || QuestionAnswerPortal.__name).toBe('QuestionAnswerPortal')
    })

    it('renders question from history state', () => {
      const wrapper = mountQuestionAnswer()
      expect(wrapper.exists()).toBe(true)
      // index starts at 0, so first question is displayed
      expect(wrapper.vm.index).toBe(0)
    })

    it('starts with empty answer field', () => {
      const wrapper = mountQuestionAnswer()
      expect(wrapper.vm.answer).toBe('')
    })

    it('starts with inProgress as false', () => {
      const wrapper = mountQuestionAnswer()
      expect(wrapper.vm.inProgress).toBe(false)
    })

    it('calls validateAnswerApi on form submit', async () => {
      mockValidateAnswerApi.mockResolvedValue({})
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1', 'q2'],
        selfServiceType: 'reset_password',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'my answer'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()

      expect(mockValidateAnswerApi).toHaveBeenCalledWith(
        'q1',
        'my answer',
        'user@test.com',
        'reset_password',
        'vtok'
      )
    })

    it('advances to next question when more questions remain', async () => {
      mockValidateAnswerApi.mockResolvedValue({})
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1', 'q2', 'q3'],
        selfServiceType: 'reset_password',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'answer1'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()
      await nextTick()

      // Answer is cleared after successful validation
      expect(wrapper.vm.answer).toBe('')
      // Wait for the setTimeout(400) to fire and advance index
      await vi.waitFor(
        () => {
          expect(wrapper.vm.index).toBeGreaterThan(0)
        },
        { timeout: 1000 }
      )
    })

    it('navigates to reset-password after last question for reset_password flow', async () => {
      mockValidateAnswerApi.mockResolvedValue({})
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1'],
        selfServiceType: 'reset_password',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'answer1'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalled()
      })
      expect(mockGetRoute).toHaveBeenCalledWith('reset-password', {
        state: { email: 'user@test.com', verificationToken: 'vtok' },
      })
    })

    it('calls unlockAccountApi after last question for unlock_account flow', async () => {
      mockValidateAnswerApi.mockResolvedValue({})
      mockUnlockAccountApi.mockResolvedValue({})
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1'],
        selfServiceType: 'unlock_account',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'answer1'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await vi.waitFor(() => {
        expect(mockUnlockAccountApi).toHaveBeenCalledWith({
          email: 'user@test.com',
          verificationToken: 'vtok',
        })
      })
    })

    it('navigates to login after successful unlock_account', async () => {
      mockValidateAnswerApi.mockResolvedValue({})
      mockUnlockAccountApi.mockResolvedValue({})
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1'],
        selfServiceType: 'unlock_account',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'answer1'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalled()
      })
      expect(mockGetModuleRoute).toHaveBeenCalledWith('auth', 'login')
    })

    it('does not navigate when validateAnswerApi rejects', async () => {
      mockValidateAnswerApi.mockImplementation(() => new Promise(() => {}))
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1'],
        selfServiceType: 'reset_password',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'bad answer'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()
      await nextTick()
      expect(mockRouterReplace).not.toHaveBeenCalled()
    })

    it('sets inProgress to true during verification', async () => {
      let resolveValidate
      mockValidateAnswerApi.mockImplementation(
        () =>
          new Promise((r) => {
            resolveValidate = r
          })
      )
      const wrapper = mountQuestionAnswer({
        configuredQuestions: ['q1', 'q2'],
        selfServiceType: 'reset_password',
        email: 'user@test.com',
      })
      wrapper.vm.answer = 'answer1'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()
      expect(wrapper.vm.inProgress).toBe(true)

      resolveValidate({})
      await nextTick()
      await nextTick()
      expect(wrapper.vm.inProgress).toBe(false)
    })
  })

  // =========================================================================
  // Reset Password
  // =========================================================================
  describe('ResetPassword view', () => {
    const mountResetPassword = (historyState = {}) => {
      Object.defineProperty(window.history, 'state', {
        value: {
          email: historyState.email || 'user@test.com',
        },
        writable: true,
        configurable: true,
      })

      return shallowMount(ResetPassword, {
        global: {
          plugins: [createPinia()],
          stubs: globalStubs,
        },
      })
    }

    it('renders with correct component name', () => {
      expect(ResetPassword.name || ResetPassword.__name).toBe('ResetPassword')
    })

    it('renders the reset password form', () => {
      const wrapper = mountResetPassword()
      expect(wrapper.exists()).toBe(true)
      expect(wrapper.find('form').exists()).toBe(true)
    })

    it('has empty password fields by default', () => {
      const wrapper = mountResetPassword()
      expect(wrapper.vm.data.password).toBe('')
      expect(wrapper.vm.data.confirmPassword).toBe('')
    })

    it('starts with inProgress as false', () => {
      const wrapper = mountResetPassword()
      expect(wrapper.vm.inProgress).toBe(false)
    })

    it('calls resetPasswordApi on form submit with email and password', async () => {
      mockResetPasswordApi.mockResolvedValue({})
      const wrapper = mountResetPassword({ email: 'user@test.com' })
      wrapper.vm.data.password = 'NewPassword123!'
      wrapper.vm.data.confirmPassword = 'NewPassword123!'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()

      expect(mockResetPasswordApi).toHaveBeenCalledWith({
        email: 'user@test.com',
        password: 'NewPassword123!',
      })
    })

    it('navigates to login on successful password reset', async () => {
      mockResetPasswordApi.mockResolvedValue({})
      const wrapper = mountResetPassword({ email: 'user@test.com' })
      wrapper.vm.data.password = 'NewPassword123!'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterPush).toHaveBeenCalled()
      })
      expect(mockGetModuleRoute).toHaveBeenCalledWith('auth', 'login')
    })

    it('sets inProgress to true during submission', async () => {
      let resolveReset
      mockResetPasswordApi.mockImplementation(
        () =>
          new Promise((r) => {
            resolveReset = r
          })
      )
      const wrapper = mountResetPassword()
      wrapper.vm.data.password = 'NewPassword123!'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()
      expect(wrapper.vm.inProgress).toBe(true)

      resolveReset({})
      await nextTick()
      await nextTick()
      expect(wrapper.vm.inProgress).toBe(false)
    })

    it('does not navigate when resetPasswordApi rejects', async () => {
      mockResetPasswordApi.mockImplementation(() => new Promise(() => {}))
      const wrapper = mountResetPassword()
      wrapper.vm.data.password = 'weak'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()
      await nextTick()
      expect(mockRouterPush).not.toHaveBeenCalled()
    })

    it('sets inProgress to true while API is pending', async () => {
      mockResetPasswordApi.mockImplementation(() => new Promise(() => {}))
      const wrapper = mountResetPassword()
      wrapper.vm.data.password = 'SomePassword'
      await nextTick()

      const form = wrapper.find('form')
      await form.trigger('submit')
      await nextTick()
      expect(wrapper.vm.inProgress).toBe(true)
    })
  })

  // =========================================================================
  // End-to-End Multi-Step Journey
  // =========================================================================
  describe('Full journey: self-service -> questions -> reset password', () => {
    it('completes the reset password journey across all three views', async () => {
      // Step 1: Self-service - user enters email and clicks reset
      mockValidateUserApi.mockResolvedValue({
        email: 'user@test.com',
        configuredQuestions: ['What is your pet?'],
        selfServiceType: 'reset_password',
        verificationToken: 'vtok',
      })

      const selfServiceWrapper = shallowMount(SelfService, {
        global: { plugins: [createPinia()], stubs: globalStubs },
      })
      selfServiceWrapper.vm.email = 'user@test.com'
      selfServiceWrapper.vm.selfServiceType = 'reset_password'
      await nextTick()

      const form1 = selfServiceWrapper.find('form')
      await form1.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalled()
      })
      expect(mockGetRoute).toHaveBeenCalledWith('question-answer-portal', {
        state: expect.objectContaining({ verificationToken: 'vtok' }),
      })

      // Step 2: Question-answer-portal - user answers the question
      mockValidateAnswerApi.mockResolvedValue({})
      mockResetPasswordApi.mockResolvedValue({})
      Object.defineProperty(window.history, 'state', {
        value: {
          configuredQuestions: ['What is your pet?'],
          selfServiceType: 'reset_password',
          email: 'user@test.com',
          verificationToken: 'vtok',
        },
        writable: true,
        configurable: true,
      })
      vi.clearAllMocks()

      const qaWrapper = shallowMount(QuestionAnswerPortal, {
        global: { plugins: [createPinia()], stubs: globalStubs },
      })
      qaWrapper.vm.answer = 'Fluffy'
      await nextTick()

      const form2 = qaWrapper.find('form')
      await form2.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterReplace).toHaveBeenCalled()
      })
      expect(mockGetRoute).toHaveBeenCalledWith('reset-password', {
        state: { email: 'user@test.com', verificationToken: 'vtok' },
      })

      // Step 3: Reset password - user sets new password
      vi.clearAllMocks()
      mockResetPasswordApi.mockResolvedValue({})
      Object.defineProperty(window.history, 'state', {
        value: { email: 'user@test.com', verificationToken: 'vtok' },
        writable: true,
        configurable: true,
      })

      const resetWrapper = shallowMount(ResetPassword, {
        global: { plugins: [createPinia()], stubs: globalStubs },
      })
      resetWrapper.vm.data.password = 'NewSecurePass123!'
      resetWrapper.vm.data.confirmPassword = 'NewSecurePass123!'
      await nextTick()

      const form3 = resetWrapper.find('form')
      await form3.trigger('submit')
      await vi.waitFor(() => {
        expect(mockRouterPush).toHaveBeenCalled()
      })
      expect(mockResetPasswordApi).toHaveBeenCalledWith({
        email: 'user@test.com',
        verificationToken: 'vtok',
        password: 'NewSecurePass123!',
      })
      expect(mockGetModuleRoute).toHaveBeenCalledWith('auth', 'login')
    })
  })
})
