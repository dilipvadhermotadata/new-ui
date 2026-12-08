import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({}),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    loggedIn: true,
    isPortalLogin: false,
    publicAccessToken: '',
    accessToken: 'token123',
  }),
}))

vi.mock('@/data/attachment', () => ({
  transformAttachment: (att) => ({ ...att, url: '/download/' }),
}))

vi.mock('@/data/ai-bot', () => ({
  chatBrainType: {
    USER_INPUT_TEXT: 'user_input_text',
    USER_INPUT_DATE: 'user_input_date',
    USER_STATIC_CHOICE: 'user_static_choice',
    USER_REF_CHOICE: 'user_ref_choice',
    BOT_RESPONSE_TEXT: 'bot_response_text',
    BUTTON: 'button',
    PLUGIN_UTILITY: 'plugin_utility',
    SEARCH_UTILITY: 'search_utility',
    ACTION_UTILITY: 'action_utility',
    TRANSFER_TO_TECHNICIAN: 'transfer_to_technician',
  },
}))

vi.mock('@/filters/datetime', () => ({
  default: (d) => `formatted-${d}`,
}))

// Mock all message renderer components
vi.mock('../message-renderer/user-text-message.vue', () => ({
  default: { name: 'UserTextMessage', template: '<div class="user-text"><slot name="bot-avatar" /><slot name="sender-avatar" /><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/user-date-message.vue', () => ({
  default: { name: 'UserDateMessage', template: '<div class="user-date"><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/user-static-choice-message.vue', () => ({
  default: { name: 'UserStaticChoiceMessage', template: '<div><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/user-ref-choice-message.vue', () => ({
  default: { name: 'UserRefChoiceMessage', template: '<div><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/bot-response-text-message.vue', () => ({
  default: { name: 'BotResponseTextMessage', template: '<div><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/bot-response-button-message.vue', () => ({
  default: { name: 'BotResponseButtonMessage', template: '<div><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/utility-plugin-message.vue', () => ({
  default: { name: 'UtilityPluginMessage', template: '<div><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))
vi.mock('../message-renderer/utility-transfer-chat-message.vue', () => ({
  default: { name: 'UtilityTransferChatMessage', template: '<div><slot /></div>', props: ['message', 'isMyMessage', 'confirmationMessage'] },
}))

import AIBotMessage from '../ai-bot-message.vue'

const mountComp = (props = {}) =>
  mount(AIBotMessage, {
    props: {
      message: { id: 1, message: 'hello', owner: 1 },
      senderId: 1,
      ...props,
    },
  })

describe('AIBotMessage', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct prop defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('senderName')).toBe('')
    expect(wrapper.props('isMyMessage')).toBe(false)
    expect(wrapper.props('chatConfig')).toEqual({})
  })

  it('showSendTime initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showSendTime).toBe(false)
  })

  it('toggleSendTime toggles showSendTime', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showSendTime).toBe(false)
    state.toggleSendTime()
    expect(state.showSendTime).toBe(true)
    state.toggleSendTime()
    expect(state.showSendTime).toBe(false)
  })

  it('messageComponent returns UserTextMessage by default', () => {
    const wrapper = mountComp({
      message: { id: 1, message: 'hi' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UserTextMessage')
  })

  it('messageComponent returns UserDateMessage for USER_INPUT_DATE', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'user_input_date' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UserDateMessage')
  })

  it('messageComponent returns UserStaticChoiceMessage for USER_STATIC_CHOICE', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'user_static_choice' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UserStaticChoiceMessage')
  })

  it('messageComponent returns UserRefChoiceMessage for USER_REF_CHOICE', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'user_ref_choice' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UserRefChoiceMessage')
  })

  it('messageComponent returns BotResponseTextMessage for BOT_RESPONSE_TEXT', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'bot_response_text' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('BotResponseTextMessage')
  })

  it('messageComponent returns BotResponseButtonMessage for BUTTON', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'button' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('BotResponseButtonMessage')
  })

  it('messageComponent returns UtilityPluginMessage for PLUGIN_UTILITY', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'plugin_utility' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UtilityPluginMessage')
  })

  it('messageComponent returns UtilityPluginMessage for SEARCH_UTILITY', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'search_utility' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UtilityPluginMessage')
  })

  it('messageComponent returns UtilityPluginMessage for ACTION_UTILITY', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'action_utility' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UtilityPluginMessage')
  })

  it('messageComponent returns UtilityTransferChatMessage for TRANSFER_TO_TECHNICIAN', () => {
    const wrapper = mountComp({
      message: { id: 1, responseType: 'transfer_to_technician' },
      senderId: 1,
    })
    const state = wrapper.vm.$.setupState
    expect(state.messageComponent.name).toBe('UtilityTransferChatMessage')
  })

  it('applies my-message class when isMyMessage is true', () => {
    const wrapper = mountComp({ isMyMessage: true })
    expect(wrapper.find('.my-message').exists()).toBe(true)
  })

  it('renders attachments section when attachments provided', () => {
    const wrapper = mountComp({
      attachments: [{ realName: 'doc.pdf' }],
    })
    expect(wrapper.text()).toContain('doc.pdf')
  })

  it('handleFileDownload opens window', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleFileDownload({ realName: 'test.pdf' })
    expect(openSpy).toHaveBeenCalledWith('/download/token123', '_blank')
    openSpy.mockRestore()
  })

  it('renders datetime', () => {
    const wrapper = mountComp({ date: 1700000000000 })
    expect(wrapper.find('.message-datetime').text()).toContain('formatted-1700000000000')
  })
})
