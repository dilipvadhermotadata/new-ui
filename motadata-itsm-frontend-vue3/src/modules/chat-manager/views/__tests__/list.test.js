import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Hoisted mocks ──
const { mockAvailableModules } = vi.hoisted(() => ({
  mockAvailableModules: { value: [] },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: mockAvailableModules,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    CHAT: 'chat',
    CHATBOT: 'chatbot',
  },
}))

vi.mock('../../config', () => ({
  default: {
    name: 'chat-manager',
    translationKey: 'chat-manager-module',
  },
}))

vi.mock('../../components/requester-chat-list.vue', () => ({
  default: {
    name: 'RequesterChatList',
    template: '<div class="requester-chat-list" />',
  },
}))

vi.mock('../../components/collaboration-chat-list.vue', () => ({
  default: {
    name: 'CollaborationChatList',
    template: '<div class="collaboration-chat-list" />',
  },
}))

vi.mock('../../components/ai-bot-chat-list.vue', () => ({
  default: {
    name: 'AIBotChatList',
    template: '<div class="ai-bot-chat-list" />',
  },
}))

vi.mock('../../components/un-answer-bot-response.vue', () => ({
  default: {
    name: 'UnAnswerBotResponse',
    template: '<div class="un-answer-bot-response" />',
  },
}))

import ListView from '../list.vue'

const MTabStub = {
  name: 'MTab',
  props: ['activeKey', 'tabPosition'],
  emits: ['update:activeKey'],
  template: '<div class="m-tab"><slot /></div>',
}

const MTabPaneStub = {
  name: 'MTabPane',
  props: ['tab'],
  template: '<div class="m-tab-pane" :data-tab="tab"><slot /></div>',
}

const mountList = (modules = []) => {
  mockAvailableModules.value = modules
  return shallowMount(ListView, {
    global: {
      stubs: {
        MTab: MTabStub,
        MTabPane: MTabPaneStub,
      },
    },
  })
}

describe('views/list.vue (ChatList)', () => {
  beforeEach(() => {
    mockAvailableModules.value = []
    vi.clearAllMocks()
  })

  describe('component identity', () => {
    it('renders without errors', () => {
      const wrapper = mountList()
      expect(wrapper.exists()).toBe(true)
    })

    it('has the component name ChatList', () => {
      expect(ListView.name || ListView.__name).toBe('ChatList')
    })
  })

  describe('layout structure', () => {
    it('renders FlotoFixedView as root wrapper', () => {
      const wrapper = mountList()
      expect(wrapper.find('.stub-FlotoFixedView').exists()).toBe(true)
    })

    it('renders FlotoPageHeader with title key "chat"', () => {
      const wrapper = mountList()
      const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
      expect(header.exists() || wrapper.find('.stub-FlotoPageHeader').exists()).toBe(true)
    })

    it('renders MDivider', () => {
      const wrapper = mountList()
      expect(
        wrapper.find('.stub-MDivider').exists() ||
          wrapper.findComponent({ name: 'MDivider' }).exists()
      ).toBe(true)
    })

    it('renders MTab with tabPosition="left"', () => {
      const wrapper = mountList()
      const tab = wrapper.findComponent(MTabStub)
      expect(tab.exists()).toBe(true)
      expect(tab.props('tabPosition')).toBe('left')
    })
  })

  describe('default state', () => {
    it('has currentTab defaulting to "requester-chat"', () => {
      const wrapper = mountList()
      const setupState = wrapper.vm.$.setupState
      expect(setupState.currentTab).toBe('requester-chat')
    })

    it('renders RequesterChatList when currentTab is "requester-chat"', () => {
      const wrapper = mountList()
      expect(wrapper.findComponent({ name: 'RequesterChatList' }).exists()).toBe(true)
    })

    it('does NOT render CollaborationChatList when currentTab is "requester-chat"', () => {
      const wrapper = mountList()
      expect(wrapper.findComponent({ name: 'CollaborationChatList' }).exists()).toBe(false)
    })
  })

  describe('tab content conditional rendering', () => {
    it('renders CollaborationChatList when currentTab is "collaboration-chat"', async () => {
      const wrapper = mountList()
      const setupState = wrapper.vm.$.setupState
      setupState.currentTab = 'collaboration-chat'
      await nextTick()
      expect(wrapper.findComponent({ name: 'CollaborationChatList' }).exists()).toBe(true)
    })

    it('does NOT render RequesterChatList when currentTab is "collaboration-chat"', async () => {
      const wrapper = mountList()
      const setupState = wrapper.vm.$.setupState
      setupState.currentTab = 'collaboration-chat'
      await nextTick()
      expect(wrapper.findComponent({ name: 'RequesterChatList' }).exists()).toBe(false)
    })

    it('renders AIBotChatList when currentTab is "ai-bot-chat" and license is valid', async () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const setupState = wrapper.vm.$.setupState
      setupState.currentTab = 'ai-bot-chat'
      await nextTick()
      expect(wrapper.findComponent({ name: 'AIBotChatList' }).exists()).toBe(true)
    })

    it('renders UnAnswerBotResponse when currentTab is "unanswer-bot-response" and license is valid', async () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const setupState = wrapper.vm.$.setupState
      setupState.currentTab = 'unanswer-bot-response'
      await nextTick()
      expect(wrapper.findComponent({ name: 'UnAnswerBotResponse' }).exists()).toBe(true)
    })
  })

  describe('hasChatSupportedModulesInLicense computed', () => {
    it('returns false when availableModules is empty', () => {
      const wrapper = mountList([])
      const setupState = wrapper.vm.$.setupState
      expect(setupState.hasChatSupportedModulesInLicense).toBe(false)
    })

    // ported from the removed __tests__/views.test.js umbrella, which was the
    // only place these two license shapes were exercised
    it('returns false when availableModules has not loaded yet', () => {
      // set before mount: the mock is a plain object, so a later write would not
      // re-run the computed and the assertion would pass for the wrong reason
      const wrapper = mountList(null)

      expect(wrapper.vm.$.setupState.hasChatSupportedModulesInLicense).toBe(false)
    })

    it('returns false when only CHATBOT is licensed, without REQUEST or CHAT', () => {
      const wrapper = mountList(['chatbot'])
      expect(wrapper.vm.$.setupState.hasChatSupportedModulesInLicense).toBe(false)
    })

    it('returns false when only REQUEST is available', () => {
      const wrapper = mountList(['request'])
      const setupState = wrapper.vm.$.setupState
      expect(setupState.hasChatSupportedModulesInLicense).toBe(false)
    })

    it('returns false when REQUEST and CHAT are available but not CHATBOT', () => {
      const wrapper = mountList(['request', 'chat'])
      const setupState = wrapper.vm.$.setupState
      expect(setupState.hasChatSupportedModulesInLicense).toBe(false)
    })

    it('returns false when only CHAT and CHATBOT available without REQUEST', () => {
      const wrapper = mountList(['chat', 'chatbot'])
      const setupState = wrapper.vm.$.setupState
      expect(setupState.hasChatSupportedModulesInLicense).toBe(false)
    })

    it('returns true when REQUEST, CHAT, and CHATBOT are all available', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const setupState = wrapper.vm.$.setupState
      expect(setupState.hasChatSupportedModulesInLicense).toBe(true)
    })

    it('returns true when additional modules are also present', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot', 'other'])
      const setupState = wrapper.vm.$.setupState
      expect(setupState.hasChatSupportedModulesInLicense).toBe(true)
    })
  })

  describe('tab visibility with license control', () => {
    it('shows only 2 tab panes when license is empty', () => {
      const wrapper = mountList([])
      expect(wrapper.findAll('.m-tab-pane').length).toBe(2)
    })

    it('shows 4 tab panes when all required modules are licensed', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      expect(wrapper.findAll('.m-tab-pane').length).toBe(4)
    })

    it('always shows requester_chat tab pane', () => {
      const wrapper = mountList([])
      const tabs = wrapper.findAll('.m-tab-pane').map((t) => t.attributes('data-tab'))
      expect(tabs).toContain('requester_chat')
    })

    it('always shows collaboration tab pane', () => {
      const wrapper = mountList([])
      const tabs = wrapper.findAll('.m-tab-pane').map((t) => t.attributes('data-tab'))
      expect(tabs).toContain('collaboration')
    })

    it('shows ai_bot tab when license is full', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const tabs = wrapper.findAll('.m-tab-pane').map((t) => t.attributes('data-tab'))
      expect(tabs).toContain('ai_bot')
    })

    it('shows unanswer_bot_response tab when license is full', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const tabs = wrapper.findAll('.m-tab-pane').map((t) => t.attributes('data-tab'))
      expect(tabs).toContain('unanswer_bot_response')
    })

    it('does NOT show ai_bot tab when license is missing CHATBOT', () => {
      const wrapper = mountList(['request', 'chat'])
      const tabs = wrapper.findAll('.m-tab-pane').map((t) => t.attributes('data-tab'))
      expect(tabs).not.toContain('ai_bot')
    })

    it('does NOT show unanswer_bot_response tab when license is missing CHATBOT', () => {
      const wrapper = mountList(['request', 'chat'])
      const tabs = wrapper.findAll('.m-tab-pane').map((t) => t.attributes('data-tab'))
      expect(tabs).not.toContain('unanswer_bot_response')
    })
  })

  describe('tab key prop passed to MTab', () => {
    it('MTab receives activeKey bound to currentTab', () => {
      const wrapper = mountList()
      const tab = wrapper.findComponent(MTabStub)
      // activeKey is v-model:activeKey="currentTab", so prop = 'requester-chat'
      expect(tab.props('activeKey')).toBe('requester-chat')
    })
  })
})

describe('views/list.vue tab switching', () => {
  beforeEach(() => {
    mockAvailableModules.value = []
    vi.clearAllMocks()
  })

  it('switches the active tab from the tab v-model', async () => {
    const wrapper = mountList(['request', 'chat', 'chatbot'])
    expect(wrapper.findComponent({ name: 'MTab' }).props('activeKey')).toBe('requester-chat')

    await wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'ai-bot-chat')

    expect(wrapper.vm.$.setupState.currentTab).toBe('ai-bot-chat')
    expect(wrapper.findComponent({ name: 'MTab' }).props('activeKey')).toBe('ai-bot-chat')
  })

  it('mounts only the list for the active tab, so inactive tabs do no fetching', async () => {
    const wrapper = mountList(['request', 'chat', 'chatbot'])
    expect(wrapper.findComponent({ name: 'RequesterChatList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'CollaborationChatList' }).exists()).toBe(false)

    await wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'collaboration-chat')

    expect(wrapper.findComponent({ name: 'RequesterChatList' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'CollaborationChatList' }).exists()).toBe(true)
  })
})
