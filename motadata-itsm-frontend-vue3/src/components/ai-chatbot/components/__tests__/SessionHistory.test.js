import { describe, it, expect, vi, beforeAll } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

// Mock IntersectionObserver for JSDOM
beforeAll(() => {
  global.IntersectionObserver = class {
    constructor() {}
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/date', () => ({
  formatRelativeDate: () => 'Today',
}))

vi.mock('moment', () => ({
  default: (v) => ({
    valueOf: () => Date.now(),
    startOf: () => ({ valueOf: () => Date.now() }),
    subtract: () => ({
      startOf: () => ({ valueOf: () => Date.now() }),
    }),
    isSameOrAfter: () => true,
    format: () => '2025-01-01',
    diff: () => 0,
  }),
}))

vi.mock('lodash/groupBy', () => ({
  default: (arr, fn) => {
    const groups = {}
    arr.forEach((item) => {
      const key = fn(item)
      if (!groups[key]) groups[key] = []
      groups[key].push(item)
    })
    return groups
  },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('../../utils/websocket-helpers', () => ({
  sendAgentInitToWebSocket: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'field', 'updateFn'],
    template: '<div class="stub-inline-edit"><slot /></div>',
  },
}))

import SessionHistory from '../SessionHistory.vue'

const MButtonStub = {
  name: 'MButton',
  template: '<button v-bind="$attrs"><slot /></button>',
  props: ['variant', 'shape'],
}

describe('SessionHistory', () => {
  function mountCmp(props = {}, aiChatOverrides = {}) {
    const aiChat = createMockAiChat(aiChatOverrides)
    return mount(SessionHistory, {
      props: { visible: false, ...props },
      global: {
        provide: {
          [AI_CHAT_INJECTION_KEY]: aiChat,
        },
        stubs: {
          MButton: MButtonStub,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows header with all chats text', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('all_chats')
  })

  it('emits close when back button is clicked', async () => {
    const wrapper = mountCmp()
    const backBtn = wrapper.find('button')
    await backBtn.trigger('click')
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('shows empty state when no sessions', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('no_previous_conversations')
  })

  it('shows start new chat text in empty state', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('start_new_chat_to_begin')
  })

  it('loadSessions populates sessions from API response', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const listSessions = vi.fn().mockResolvedValue({
      items: [{ session_id: 's1', session_name: 'Chat 1', created_at: Date.now() }],
      total: 1,
    })
    const wrapper = mountCmp({}, { listSessions })
    const state = wrapper.vm.$.setupState
    await state.loadSessions()
    await flushPromises()
    expect(state.sessions).toHaveLength(1)
    expect(state.sessions[0].session_id).toBe('s1')
    expect(state.totalSessions).toBe(1)
  })

  it('loadSessions does nothing when already loading', async () => {
    const listSessions = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountCmp({}, { listSessions })
    const state = wrapper.vm.$.setupState
    state.isLoading = true
    await state.loadSessions()
    expect(listSessions).not.toHaveBeenCalled()
  })

  it('hasMore is true when sessions < totalSessions', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.sessions = [{ session_id: 's1' }]
    state.totalSessions = 5
    expect(state.hasMore).toBe(true)
  })

  it('hasMore is false when all sessions loaded', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.sessions = [{ session_id: 's1' }]
    state.totalSessions = 1
    expect(state.hasMore).toBe(false)
  })

  it('handleSelectSession emits close when selecting current session', async () => {
    const wrapper = mountCmp({}, { sessionId: ref('s1') })
    const state = wrapper.vm.$.setupState
    await state.handleSelectSession({ session_id: 's1' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('handleSelectSession calls loadSession and emits session-selected for new session', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const loadSession = vi.fn().mockResolvedValue(null)
    const wrapper = mountCmp({}, { sessionId: ref('other'), loadSession })
    const state = wrapper.vm.$.setupState
    await state.handleSelectSession({ session_id: 'new-session' })
    await flushPromises()
    // type is undefined for this session → forwarded as-is alongside the id
    expect(loadSession).toHaveBeenCalledWith('new-session', undefined)
    expect(wrapper.emitted('session-selected')).toBeTruthy()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('handleSelectSession forwards session.type to loadSession', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const loadSession = vi.fn().mockResolvedValue(null)
    const wrapper = mountCmp({}, { sessionId: ref('other'), loadSession })
    const state = wrapper.vm.$.setupState
    await state.handleSelectSession({ session_id: 'new-session', type: 'team' })
    await flushPromises()
    expect(loadSession).toHaveBeenCalledWith('new-session', 'team')
  })

  it('handleSelectSession switches active agent/team when ref_id differs', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const setSelectedAgent = vi.fn()
    const setSelectedType = vi.fn()
    const wrapper = mountCmp(
      {},
      {
        sessionId: ref('other'),
        selectedAgentUuid: ref('current-agent'),
        setSelectedAgent,
        setSelectedType,
        agents: ref([{ uuid: 'agent-9', name: 'Bot Nine' }]),
        loadSession: vi.fn().mockResolvedValue(null),
      }
    )
    const state = wrapper.vm.$.setupState
    await state.handleSelectSession({ session_id: 's2', ref_id: 'agent-9', type: 'agent' })
    await flushPromises()
    expect(setSelectedAgent).toHaveBeenCalledWith({ uuid: 'agent-9', name: 'Bot Nine' })
    expect(setSelectedType).toHaveBeenCalledWith('agent')
  })

  it('handleSelectSession does NOT switch agent when ref_id matches current selection', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const setSelectedAgent = vi.fn()
    const wrapper = mountCmp(
      {},
      {
        sessionId: ref('other'),
        selectedAgentUuid: ref('agent-9'),
        setSelectedAgent,
        loadSession: vi.fn().mockResolvedValue(null),
      }
    )
    const state = wrapper.vm.$.setupState
    await state.handleSelectSession({ session_id: 's2', ref_id: 'agent-9' })
    await flushPromises()
    expect(setSelectedAgent).not.toHaveBeenCalled()
  })

  it('componentMap maps agent and team uuids to names from the shared cache', () => {
    const wrapper = mountCmp(
      {},
      {
        agents: ref([{ uuid: 'a1', name: 'Bot A' }]),
        teams: ref([{ uuid: 't1', name: 'Team X' }]),
      }
    )
    const state = wrapper.vm.$.setupState
    expect(state.componentMap).toEqual({ a1: 'Bot A', t1: 'Team X' })
  })

  it('componentMap is empty when shared lists are unavailable', () => {
    const wrapper = mountCmp()
    expect(wrapper.vm.$.setupState.componentMap).toEqual({})
  })

  it('calls ensureComponents on mount to warm the shared cache', () => {
    const ensureComponents = vi.fn().mockResolvedValue({ agents: [], teams: [] })
    mountCmp({}, { ensureComponents })
    expect(ensureComponents).toHaveBeenCalled()
  })

  it('handleSelectSession returns early when editingSessionId is set', async () => {
    const loadSession = vi.fn()
    const wrapper = mountCmp({}, { loadSession })
    const state = wrapper.vm.$.setupState
    state.editingSessionId = 'some-session'
    await state.handleSelectSession({ session_id: 'new-session' })
    expect(loadSession).not.toHaveBeenCalled()
  })

  it('handleNewChat calls startNewSession and emits close', async () => {
    const startNewSession = vi.fn()
    const wrapper = mountCmp({}, { startNewSession })
    const state = wrapper.vm.$.setupState
    state.handleNewChat()
    expect(startNewSession).toHaveBeenCalled()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('handleEditingChange sets editingSessionId when editing', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.handleEditingChange('session-abc', true)
    expect(state.editingSessionId).toBe('session-abc')
  })

  it('handleEditingChange clears editingSessionId when not editing', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.editingSessionId = 'session-abc'
    state.handleEditingChange('session-abc', false)
    expect(state.editingSessionId).toBeNull()
  })

  it('updateSessionName calls updateSessionName and updates local session', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const updateSessionName = vi.fn().mockResolvedValue(null)
    const wrapper = mountCmp({}, { updateSessionName })
    const state = wrapper.vm.$.setupState
    state.sessions = [{ session_id: 's1', session_name: 'Old Name' }]
    await state.updateSessionName('s1', 'New Name')
    await flushPromises()
    expect(updateSessionName).toHaveBeenCalledWith('s1', 'New Name')
    expect(state.sessions[0].session_name).toBe('New Name')
  })

  it('handleDelete removes session when removal succeeds', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const removeSession = vi.fn().mockResolvedValue(true)
    const wrapper = mountCmp({}, { removeSession })
    const state = wrapper.vm.$.setupState
    state.sessions = [{ session_id: 's1' }, { session_id: 's2' }]
    state.totalSessions = 2
    await state.handleDelete({ session_id: 's1' })
    await flushPromises()
    expect(state.sessions).toHaveLength(1)
    expect(state.sessions[0].session_id).toBe('s2')
    expect(state.totalSessions).toBe(1)
  })

  it('handleDelete does not remove session when removal fails', async () => {
    const { flushPromises } = await import('@vue/test-utils')
    const removeSession = vi.fn().mockResolvedValue(false)
    const wrapper = mountCmp({}, { removeSession })
    const state = wrapper.vm.$.setupState
    state.sessions = [{ session_id: 's1' }]
    state.totalSessions = 1
    await state.handleDelete({ session_id: 's1' })
    await flushPromises()
    expect(state.sessions).toHaveLength(1)
  })

  it('getTimeCategory returns today for current timestamp', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    expect(state.getTimeCategory(Date.now())).toBe('today')
  })

  it('shows sessions list when sessions exist', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.sessions = [
      { session_id: 's1', session_name: 'My Chat', created_at: Date.now(), message_count: 3 },
    ]
    await wrapper.vm.$nextTick()
    // The group label 'today' is rendered in the group header div (outside InlineEdit stub)
    expect(wrapper.text()).toContain('today')
    // The sessions list section should be present (not empty state)
    expect(wrapper.find('.stub-inline-edit').exists()).toBe(true)
  })

  it('shows loading indicator when isLoading and sessions empty', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    state.isLoading = true
    state.sessions = []
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('loading_sessions')
  })
})
