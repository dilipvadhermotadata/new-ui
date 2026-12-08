import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((n, opts) => ({ name: n, ...opts })),
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))
vi.mock('../../support-portal-api', () => ({
  validateAnswerApi: vi.fn().mockResolvedValue({}),
  unlockAccountApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { template: '<input />', props: ['modelValue'] },
}))
vi.mock('@composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import QuestionAnswerPortal from '../../views/question-answer-portal.vue'

const defaultStubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoPageHeader: { template: '<div><slot /></div>', props: ['title'] },
  FlotoScrollView: { template: '<div><slot /></div>' },
  FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
  FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  PasswordInput: { template: '<input />', props: ['modelValue'] },
  MButton: { template: '<button><slot /></button>', props: ['loading', 'type'] },
  MRow: { template: '<div><slot /></div>', props: ['gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
}

describe('QuestionAnswerPortal', () => {
  let validateAnswerApiMock
  let unlockAccountApiMock

  beforeEach(async () => {
    vi.clearAllMocks()
    const api = await import('../../support-portal-api')
    validateAnswerApiMock = api.validateAnswerApi
    unlockAccountApiMock = api.unlockAccountApi
    validateAnswerApiMock.mockResolvedValue({})
    unlockAccountApiMock.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    Object.defineProperty(window.history, 'state', {
      value: {
        configuredQuestions: ['What is your pet name?'],
        selfServiceType: 'reset_password',
        email: 'test@test.com',
        verificationToken: 'vtok',
      },
      writable: true,
      configurable: true,
    })
    return shallowMount(QuestionAnswerPortal, {
      global: {
        plugins: [createPinia()],
        stubs: defaultStubs,
      },
      ...options,
    })
  }

  const mountWithState = (historyState) => {
    Object.defineProperty(window.history, 'state', {
      value: historyState,
      writable: true,
      configurable: true,
    })
    return shallowMount(QuestionAnswerPortal, {
      global: {
        plugins: [createPinia()],
        stubs: defaultStubs,
      },
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(QuestionAnswerPortal.name || QuestionAnswerPortal.__name).toBe('QuestionAnswerPortal')
  })

  it('renders verify button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('verify')
  })

  it('renders cancel button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('cancel')
  })

  describe('verifyAnswer', () => {
    it('calls validateAnswerApi with correct arguments', async () => {
      const wrapper = mountComponent()
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      expect(validateAnswerApiMock).toHaveBeenCalledWith(
        'What is your pet name?',
        'myAnswer',
        'test@test.com',
        'reset_password',
        'vtok'
      )
    })

    it('sets inProgress to true while verifying', () => {
      const wrapper = mountComponent()
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      expect(wrapper.vm.inProgress).toBe(true)
    })

    it('navigates to reset-password route when selfServiceType is reset_password and last question', async () => {
      const wrapper = mountComponent()
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      await vi.waitFor(() => {
        expect(mockReplace).toHaveBeenCalled()
      })
      expect(mockReplace).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'reset-password',
          state: { email: 'test@test.com', verificationToken: 'vtok' },
        })
      )
    })

    it('clears answer after successful validation', async () => {
      const wrapper = mountComponent()
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      await vi.waitFor(() => {
        expect(wrapper.vm.answer).toBe('')
      })
    })

    it('calls unlockAccountApi when selfServiceType is unlock_account and last question', async () => {
      const wrapper = mountWithState({
        configuredQuestions: ['What is your pet name?'],
        selfServiceType: 'unlock_account',
        email: 'test@test.com',
        verificationToken: 'vtok',
      })
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      await vi.waitFor(() => {
        expect(unlockAccountApiMock).toHaveBeenCalledWith({
          email: 'test@test.com',
          verificationToken: 'vtok',
        })
      })
    })

    it('navigates to login after unlockAccountApi succeeds', async () => {
      const wrapper = mountWithState({
        configuredQuestions: ['What is your pet name?'],
        selfServiceType: 'unlock_account',
        email: 'test@test.com',
        verificationToken: 'vtok',
      })
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      await vi.waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith(expect.objectContaining({ name: 'auth.login' }))
      })
    })

    it('increments index when there are more questions', async () => {
      vi.useFakeTimers()
      const wrapper = mountWithState({
        configuredQuestions: ['Question 1?', 'Question 2?'],
        selfServiceType: 'reset_password',
        email: 'test@test.com',
      })
      wrapper.vm.answer = 'myAnswer'
      wrapper.vm.verifyAnswer()
      // Flush the validateAnswerApi promise
      await vi.waitFor(() => {
        expect(wrapper.vm.answer).toBe('')
      })
      // Advance past the 400ms setTimeout
      vi.advanceTimersByTime(500)
      expect(wrapper.vm.index).toBe(1)
      vi.useRealTimers()
    })

    it('does not navigate when validateAnswerApi stays pending', async () => {
      validateAnswerApiMock.mockReturnValueOnce(new Promise(() => {}))
      const wrapper = mountComponent()
      wrapper.vm.answer = 'wrongAnswer'
      wrapper.vm.verifyAnswer()
      await new Promise((r) => setTimeout(r, 10))
      expect(mockReplace).not.toHaveBeenCalled()
      expect(wrapper.vm.inProgress).toBe(true)
    })
  })
})
