import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '123' } }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}_${JSON.stringify(p)}` : k) }),
}))

vi.mock('@/state/branding/brandingStore', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Motadata', email: 'info@motadata.com' },
  }),
}))

vi.mock('@/utils/id', () => ({
  generateId: () => 'mock-id-123',
}))

vi.mock('@/utils/auth', () => ({
  isLoggedIn: () => true,
}))

// `moment` is pulled in via the `@utils/date` -> `@utils/moment` import chain,
// which loads `moment-java-format-parser.js`. That parser runs `init(moment)` at
// module load and assigns onto `moment.fn`, so the mock MUST expose an `fn`
// object or init throws "Cannot set properties of undefined".
vi.mock('moment', () => {
  const momentFn = (d) => ({ valueOf: () => 1700000000000, format: () => '' })
  momentFn.fn = {}
  return { default: momentFn }
})

const { mockBus } = vi.hoisted(() => {
  const mockBus = {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  }
  return { mockBus }
})
vi.mock('@utils/emitter', () => ({
  default: mockBus,
}))

const mockSendMessageApi = vi.fn()
const mockChatPreviewSendMessageApi = vi.fn()
vi.mock('../../chat-api', () => ({
  sendMessageApi: (...args) => mockSendMessageApi(...args),
  chatPreviewSendMessageApi: (...args) => mockChatPreviewSendMessageApi(...args),
}))

vi.mock('../ai-bot-chat-messages.vue', () => ({
  default: {
    name: 'AIBotChatMessages',
    template: '<div class="stub-messages"><slot /></div>',
    props: ['owner', 'room', 'chatLimit', 'defaultMessages', 'chatConfig', 'requester'],
    emits: ['send-message', 'bot-name', 'confirmation-message'],
  },
}))

vi.mock('../ai-bot-compose.vue', () => ({
  default: {
    name: 'AIBotCompose',
    template: '<div class="stub-compose"><slot /></div>',
    props: ['confirmationMessage'],
    emits: ['send-message'],
  },
}))

vi.mock('../message-confirm-modal.vue', () => ({
  default: {
    name: 'MessageConfirmModal',
    template: '<div class="stub-modal"><slot name="icon" /><slot name="message" /></div>',
    props: ['open', 'preventAutoCloseOnConfirm'],
    emits: ['hide', 'confirm'],
  },
}))

import AIBotChatBox from '../ai-bot-chat-box.vue'

const mountComp = (props = {}) =>
  mount(AIBotChatBox, {
    props: {
      owner: { id: 1, name: 'Test' },
      room: { id: 10, user: { id: 2 } },
      ...props,
    },
  })

describe('AIBotChatBox', () => {
  beforeEach(() => {
    mockSendMessageApi.mockReset()
    mockChatPreviewSendMessageApi.mockReset()
    mockBus.emit.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct prop defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('transferTimeout')).toBe(0)
    expect(wrapper.props('defaultMessages')).toEqual([])
    expect(wrapper.props('defaultUnreadCount')).toBe(0)
    expect(wrapper.props('chatLimit')).toBe(50)
    expect(wrapper.props('isChatPreview')).toBe(false)
    expect(wrapper.props('chatConfig')).toEqual({})
  })

  it('isAiTyping initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isAiTyping).toBe(false)
  })

  it('showModal initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showModal).toBe(false)
  })

  it('branding computed returns store branding', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.branding).toEqual({ name: 'Motadata', email: 'info@motadata.com' })
  })

  it('handleSendMessage shows modal when confirmationMessage exists', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.confirmationMessage = 'Are you sure?'
    state.handleSendMessage({ message: 'hello' })
    expect(state.showModal).toBe(true)
    expect(state.pendingMessage).toEqual({ message: 'hello' })
  })

  it('handleSendMessage calls sendMessage directly when no confirmation', () => {
    mockSendMessageApi.mockResolvedValue([])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.confirmationMessage = undefined
    state.handleSendMessage({ message: 'hello' })
    expect(state.showModal).toBe(false)
    expect(mockBus.emit).toHaveBeenCalledWith('app:send-message', expect.any(Array))
  })

  it('sendMessage emits bus event and calls API', async () => {
    mockSendMessageApi.mockResolvedValue([{ ownerName: 'Bot' }])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.sendMessage({ message: 'test' })

    expect(mockBus.emit).toHaveBeenCalledWith('app:send-message', [
      expect.objectContaining({
        id: 'mock-id-123',
        owner: 1,
        message: 'test',
      }),
    ])
    expect(state.isAiTyping).toBe(true)
  })

  it('sendMessage uses chatPreviewSendMessageApi when isChatPreview', () => {
    mockChatPreviewSendMessageApi.mockResolvedValue([])
    const wrapper = mountComp({ isChatPreview: true })
    const state = wrapper.vm.$.setupState
    state.sendMessage({ message: 'test' })
    expect(mockChatPreviewSendMessageApi).toHaveBeenCalled()
  })

  it('sendMessage uses pendingMessage when available', () => {
    mockSendMessageApi.mockResolvedValue([])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.pendingMessage = { message: 'pending msg' }
    state.sendMessage({ message: 'original' })
    expect(mockBus.emit).toHaveBeenCalledWith('app:send-message', [
      expect.objectContaining({ message: 'pending msg' }),
    ])
  })

  it('sendMessage sets isAiTyping false on API success', async () => {
    mockSendMessageApi.mockResolvedValue([{ ownerName: 'Bot' }])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.sendMessage({ message: 'test' })
    // Wait for promise to resolve
    await vi.waitFor(() => {
      expect(state.isAiTyping).toBe(false)
    })
  })

  it('sendMessage sets aiBotName from response', async () => {
    mockSendMessageApi.mockResolvedValue([{ ownerName: 'SmartBot' }])
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.sendMessage({ message: 'test' })
    await vi.waitFor(() => {
      expect(state.aiBotName).toBe('SmartBot')
    })
  })

  it('handleStartNewConversation emits start-new-conversation', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleStartNewConversation()
    expect(wrapper.emitted('start-new-conversation')).toBeTruthy()
  })

  it('renders branding name and email', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('Motadata')
    expect(wrapper.text()).toContain('info@motadata.com')
  })
})
