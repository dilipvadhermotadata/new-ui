import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetQuestionsApi = vi.fn().mockResolvedValue({ items: [] })
const mockUpdateUserProfileApi = vi.fn().mockResolvedValue({})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div />',
    props: ['modelValue', 'enabledEncryption', 'rules', 'vid'],
  },
}))

vi.mock('@modules/it-infrastructure/it-infrastructure-api', () => ({
  getQuestionsApi: (...args) => mockGetQuestionsApi(...args),
}))

vi.mock('@state/auth/api', () => ({
  updateUserProfileApi: (...args) => mockUpdateUserProfileApi(...args),
}))

import SecurityQuestionAnswerDrawer from '../security-question-answer-drawer.vue'

describe('SecurityQuestionAnswerDrawer', () => {
  beforeEach(() => {
    mockGetQuestionsApi.mockClear()
    mockUpdateUserProfileApi.mockClear()
    vi.useFakeTimers()
  })

  const mountComponent = (props = {}) =>
    shallowMount(SecurityQuestionAnswerDrawer, {
      props: {
        configuredQuestions: [],
        ...props,
      },
    })

  it('renders without errors', () => {
    vi.useRealTimers()
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name SecurityQuestionAnswerDrawer', () => {
    vi.useRealTimers()
    expect(mountComponent().vm.$options.name).toBe('SecurityQuestionAnswerDrawer')
  })

  it('starts with drawer closed', () => {
    vi.useRealTimers()
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('trigger opens drawer after timeout and loads questions', async () => {
    mockGetQuestionsApi.mockResolvedValue({
      items: [{ text: 'Q1', key: 'q1' }],
    })
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(mockGetQuestionsApi).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('cancelAction closes the drawer', () => {
    vi.useRealTimers()
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.setupState.cancelAction()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleFormSubmit calls updateUserProfileApi and emits refresh', async () => {
    vi.useRealTimers()
    mockUpdateUserProfileApi.mockResolvedValue({})
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.securityQuestions = [
      { key: 'q1', value: 'a1' },
      { key: 'q2', value: 'a2' },
    ]
    wrapper.vm.$.setupState.handleFormSubmit()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(mockUpdateUserProfileApi).toHaveBeenCalledWith({
      securityQuestions: [
        { key: 'q1', value: 'a1' },
        { key: 'q2', value: 'a2' },
      ],
      displaySecurityPopup: false,
    })
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  // Bug 44542: answers are stored via PasswordInput's built-in encryption
  // (enabledEncryption defaults to true). Passing :enabled-encryption="false"
  // stored plaintext, which could never match the encrypted value that
  // question-answer-portal.vue sends on verify.
  describe('answer encryption', () => {
    const openDrawer = async () => {
      const wrapper = mountComponent({
        configuredQuestions: [{ name: 'Question 1' }, { name: 'Question 2' }],
      })
      wrapper.vm.$.setupState.trigger()
      vi.advanceTimersByTime(500)
      await flushPromises()
      return wrapper
    }

    it('renders an answer and confirm field per configured question', async () => {
      const wrapper = await openDrawer()
      expect(wrapper.findAllComponents({ name: 'PasswordInput' })).toHaveLength(4)
      vi.useRealTimers()
    })

    it('never disables encryption on any answer field', async () => {
      const wrapper = await openDrawer()
      const fields = wrapper.findAllComponents({ name: 'PasswordInput' })
      fields.forEach((field) => {
        expect(field.props('enabledEncryption')).not.toBe(false)
      })
      vi.useRealTimers()
    })

    // Rules must sit on PasswordInput, which validates the decrypted innerValue.
    // On a wrapping FlotoFormItem they would see the ciphertext instead, making
    // min:5 unfailable (ciphertext is always >= 24 chars) and capping answers at
    // ~63 plaintext chars via short_text's 100-char limit.
    it('puts the answer rules on PasswordInput, not on a wrapper', async () => {
      const wrapper = await openDrawer()
      const answer = wrapper.findAllComponents({ name: 'PasswordInput' })[0]
      expect(answer.props('rules')).toBe('min:5|required|trim|short_text')
      expect(answer.props('vid')).toBe('answer1')
      vi.useRealTimers()
    })

    it('puts the confirm rules on PasswordInput and cross-references the answer vid', async () => {
      const wrapper = await openDrawer()
      const confirm = wrapper.findAllComponents({ name: 'PasswordInput' })[1]
      expect(confirm.props('rules')).toContain('confirmed:@answer1')
      expect(confirm.props('vid')).toBe('confirm1')
      vi.useRealTimers()
    })

    it('leaves enabledEncryption unset so the component default applies', async () => {
      const wrapper = await openDrawer()
      const fields = wrapper.findAllComponents({ name: 'PasswordInput' })
      fields.forEach((field) => {
        expect(field.props('enabledEncryption')).toBeUndefined()
      })
      vi.useRealTimers()
    })

    it('submits answer values untouched, since PasswordInput already encrypted them', async () => {
      vi.useRealTimers()
      mockUpdateUserProfileApi.mockResolvedValue({})
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.securityQuestions = [
        { key: 'q1', value: 'ciphertext-1', confirm_answer: 'ciphertext-1' },
      ]
      wrapper.vm.$.setupState.handleFormSubmit()
      await flushPromises()
      const [payload] = mockUpdateUserProfileApi.mock.calls[0]
      expect(payload.securityQuestions).toEqual([{ key: 'q1', value: 'ciphertext-1' }])
    })

    it('omits confirm_answer from the submitted payload', async () => {
      vi.useRealTimers()
      mockUpdateUserProfileApi.mockResolvedValue({})
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.securityQuestions = [{ key: 'q1', value: 'a1', confirm_answer: 'a1' }]
      wrapper.vm.$.setupState.handleFormSubmit()
      await flushPromises()
      const [payload] = mockUpdateUserProfileApi.mock.calls[0]
      expect(payload.securityQuestions[0]).not.toHaveProperty('confirm_answer')
    })
  })

  it('initializes securityQuestions from configuredQuestions', () => {
    const configured = [{ name: 'Question 1' }, { name: 'Question 2' }]
    const wrapper = mountComponent({ configuredQuestions: configured })
    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(500)
    const sq = wrapper.vm.$.setupState.securityQuestions
    expect(sq).toHaveLength(2)
    expect(sq[0].key).toBe('Question 1')
    expect(sq[1].key).toBe('Question 2')
    vi.useRealTimers()
  })
})
