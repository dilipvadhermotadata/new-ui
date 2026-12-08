import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasAiFeature: { value: true } }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/constants', () => ({
  default: {},
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

const mockPageContext = {
  pageContext: { value: {} },
  hasContext: { value: false },
  contextSummary: { value: '' },
  setPageContext: vi.fn(),
  updatePageContext: vi.fn(),
  clearPageContext: vi.fn(),
  setRouteContext: vi.fn(),
}

vi.mock('@/components/ai-chatbot/composables/usePageContext', () => ({
  usePageContext: () => mockPageContext,
}))

// Stub child components
const mockProviderMethods = {
  open: vi.fn(),
  close: vi.fn(),
  toggle: vi.fn(),
  sendMessage: vi.fn(),
  clearChat: vi.fn(),
}

vi.mock('@/components/ai-chatbot/AiChatProvider.vue', () => ({
  default: {
    name: 'AiChatProvider',
    props: ['apiUrl', 'agentId', 'baseUrl', 'getHeaders', 'initialMessages', 'socketUrl', 'pageContext'],
    setup(props, { expose }) {
      expose(mockProviderMethods)
      return {}
    },
    template: '<div class="ai-chat-provider"><slot /></div>',
  },
}))

vi.mock('@/components/ai-chatbot/components/FloatingButton.vue', () => ({
  default: {
    name: 'FloatingButton',
    props: ['showPulse', 'unreadCount'],
    template: '<div class="floating-button" />',
  },
}))

vi.mock('@/components/ai-chatbot/components/ChatWindow.vue', () => ({
  default: {
    name: 'ChatWindow',
    props: ['title'],
    template: '<div class="chat-window"><slot name="header-extra" /></div>',
  },
}))

import AiChatbot from '../AiChatbot.vue'

const mountComp = (props = {}) => mount(AiChatbot, { props })

describe('AiChatbot', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AiChatProvider', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.ai-chat-provider').exists()).toBe(true)
  })

  it('shows FloatingButton by default', () => {
    const wrapper = mountComp({ showFloatingButton: true })
    expect(wrapper.find('.floating-button').exists()).toBe(true)
  })

  it('hides FloatingButton when showFloatingButton is false', () => {
    const wrapper = mountComp({ showFloatingButton: false })
    expect(wrapper.find('.floating-button').exists()).toBe(false)
  })

  it('currentPageContext computed reflects pageContext', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.currentPageContext).toEqual({})
  })

  it('exposes open method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.open).toBe('function')
  })

  it('exposes close method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.close).toBe('function')
  })

  it('exposes toggle method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.toggle).toBe('function')
  })

  it('exposes sendMessage method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.sendMessage).toBe('function')
  })

  it('exposes clearChat method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.clearChat).toBe('function')
  })

  it('exposes setPageContext method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.setPageContext).toBe('function')
  })

  it('exposes hasContext', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(exposed.hasContext).toBeDefined()
  })
})
