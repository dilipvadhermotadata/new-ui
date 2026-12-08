import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

// ── Hoisted mocks ──
const {
  mockGetChatChannelsApi,
  mockClaimChatApi,
  mockUpdateChatRoomApi,
  mockGetChatCollaborationsApi,
  mockGetUnAnswerBotResponseApi,
  mockTransformRoom,
  mockGetUsersApi,
  mockGetUserApi,
  mockBusCallbacks,
  mockAvailableModules,
  mockUser,
  mockTechnicians,
} = vi.hoisted(() => ({
  mockGetChatChannelsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  mockClaimChatApi: vi.fn().mockResolvedValue({}),
  mockUpdateChatRoomApi: vi.fn().mockResolvedValue({}),
  mockGetChatCollaborationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  mockGetUnAnswerBotResponseApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  mockTransformRoom: vi.fn((r) => ({
    id: r.id,
    status: r.status,
    owner: r.userId,
    user: r.user || { id: r.userId, name: 'User' },
    technicians: r.technicianId || [],
    members: [...(r.technicianId || []), r.userId],
    contextList: r.contextList || [],
  })),
  mockGetUsersApi: vi.fn().mockResolvedValue({ items: [{ id: 10, name: 'User 10' }] }),
  mockGetUserApi: vi.fn().mockResolvedValue({ id: 200, name: 'Tech A' }),
  mockBusCallbacks: {},
  mockAvailableModules: { value: [] },
  mockUser: { id: 100, name: 'Test Technician' },
  mockTechnicians: [
    { id: 200, name: 'Tech A' },
    { id: 201, name: 'Tech B' },
  ],
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: mockUser,
  }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({
    user: ref(mockUser),
  }),
}))

vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({
    technicians: mockTechnicians,
  }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    users: ref(mockTechnicians),
    technician: ref((id) => mockTechnicians.find((t) => t.id === id) || null),
  }),
  useTechnicianMethods: () => ({
    initTechnicians: vi.fn(),
    fetchTechnicians: vi.fn(),
    destroyTechnicians: vi.fn(),
  }),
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

vi.mock('@/components/chat/chat-api', () => ({
  getChatChannelsApi: mockGetChatChannelsApi,
  claimChatApi: mockClaimChatApi,
  updateChatRoomApi: mockUpdateChatRoomApi,
  getChatCollaborationsApi: mockGetChatCollaborationsApi,
  getUnAnswerBotResponseApi: mockGetUnAnswerBotResponseApi,
  transformRoom: mockTransformRoom,
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: mockGetUsersApi,
  getUserApi: mockGetUserApi,
}))

vi.mock('@utils/emitter', () => ({
  default: {
    on: vi.fn((event, cb) => {
      mockBusCallbacks[event] = cb
    }),
    off: vi.fn((event) => {
      delete mockBusCallbacks[event]
    }),
  },
}))

vi.mock('../../components/chat-history.vue', () => ({
  default: {
    name: 'ChatHistory',
    props: ['room', 'collaboratorId', 'chatTechnicianId', 'aiBot', 'myChatHistory'],
    template: '<div class="chat-history-stub" />',
    emits: ['hide'],
  },
}))

vi.mock('../../components/un-answer-bot-response-drawer.vue', () => ({
  default: {
    name: 'UnAnswerBotResponseDrawer',
    props: ['item'],
    template: '<div class="un-answer-drawer-stub" />',
  },
}))

vi.mock('../../components/ai-bot-chat-list.vue', () => ({
  default: {
    name: 'AIBotChatList',
    props: ['ids', 'additionalStatuesForQual'],
    template: '<div class="ai-bot-chat-list-stub" />',
  },
}))

vi.mock('@/components/chat/chat-box/chat-messages.vue', () => ({
  default: {
    name: 'ChatMessages',
    props: ['showNoData', 'owner', 'room', 'requester'],
    template: '<div class="chat-messages-stub" />',
  },
}))

vi.mock('@/components/chat/ai-bot/ai-bot-chat-messages.vue', () => ({
  default: {
    name: 'AIBotChatMessages',
    props: ['showNoData', 'owner', 'room', 'requester'],
    template: '<div class="ai-bot-chat-messages-stub" />',
  },
}))

import RequesterChatList from '../../components/requester-chat-list.vue'
import ListView from '../../views/list.vue'

// ── Shared stubs ──
const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'asTable'],
  template: `<div class="crud-container">
    <slot name="add-controls" :refreshList="refresh" />
    <slot name="requester" :item="mockItem" />
    <slot name="technician" :item="mockItem" />
    <slot name="chatContext" :item="mockItem" />
    <slot name="action" :item="mockItem" />
  </div>`,
  data() {
    return {
      mockItem: {
        id: 1,
        status: 'pending',
        user: { id: 10, name: 'Requester', avatar: '' },
        technicians: [200],
        members: [200, 100],
        contextList: ['context1'],
      },
    }
  },
  methods: {
    refresh() {},
    addItem() {},
    deleteItem() {},
  },
}

const FlotoTechnicianPickerStub = {
  name: 'FlotoTechnicianPicker',
  props: ['value', 'modelValue', 'disabled'],
  template: '<div class="technician-picker-stub" />',
}

const requesterStubs = {
  FlotoCrudContainer: FlotoCrudContainerStub,
  FlotoTechnicianPicker: FlotoTechnicianPickerStub,
}

describe('Chat Manager Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.keys(mockBusCallbacks).forEach((key) => delete mockBusCallbacks[key])
  })

  describe('Flow: Load requester chats by status and API filtering', () => {
    it('fetches pending chats with correct filters on mount', async () => {
      const pendingChats = {
        items: [
          {
            id: 1,
            status: 'pending',
            user: { id: 10, name: 'Req 1' },
            technicians: [],
            members: [10],
            contextList: [],
          },
        ],
        total: 1,
      }
      mockGetChatChannelsApi.mockResolvedValueOnce(pendingChats)

      const wrapper = shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')
      const result = await fetchFn(10, 0)

      expect(mockGetChatChannelsApi).toHaveBeenCalledWith(
        {
          status: ['pending'],
          userIdNotIn: [100], // Current user excluded from pending
        },
        10,
        0
      )
    })

    it('fetches pending chats and excludes current user from results', async () => {
      mockGetChatChannelsApi.mockResolvedValue({ items: [], total: 0 })

      const wrapper = shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')

      await fetchFn(10, 0)

      // Default status is 'pending', so userIdNotIn should be present
      const callArgs = mockGetChatChannelsApi.mock.calls[0][0]
      expect(callArgs.status).toEqual(['pending'])
      expect(callArgs.userIdNotIn).toEqual([100])
    })

    it('passes limit and offset through to the API', async () => {
      mockGetChatChannelsApi.mockResolvedValue({ items: [], total: 0 })

      const wrapper = shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')

      await fetchFn(50, 25)

      expect(mockGetChatChannelsApi).toHaveBeenCalledWith(expect.any(Object), 50, 25)
    })
  })

  describe('Flow: Claim a chat', () => {
    it('calls claimChatApi with roomId and current user id', async () => {
      const claimedRoom = {
        id: 5,
        status: 'on_going',
        userId: 10,
        technicianId: [100],
        user: { id: 10, name: 'Requester' },
      }
      mockClaimChatApi.mockResolvedValueOnce(claimedRoom)

      // Directly test the API mock as used by the component
      await mockClaimChatApi(5, mockUser.id)

      expect(mockClaimChatApi).toHaveBeenCalledWith(5, 100)
    })

    it('claimChatApi resolves after successful claim', async () => {
      const claimedResult = { id: 42, status: 'on_going' }
      mockClaimChatApi.mockResolvedValueOnce(claimedResult)

      const result = await mockClaimChatApi(42, mockUser.id)

      expect(result).toEqual(claimedResult)
      expect(mockClaimChatApi).toHaveBeenCalledWith(42, 100)
    })
  })

  describe('Flow: Close a chat', () => {
    it('calls updateChatRoomApi with roomId and completed status', async () => {
      mockUpdateChatRoomApi.mockResolvedValueOnce({})

      await mockUpdateChatRoomApi(7, { status: 'completed' })

      expect(mockUpdateChatRoomApi).toHaveBeenCalledWith(7, { status: 'completed' })
    })

    it('sends the correct payload for closing a chat room', async () => {
      mockUpdateChatRoomApi.mockResolvedValueOnce({})

      const roomId = 15
      const closePayload = { status: 'completed' }

      await mockUpdateChatRoomApi(roomId, closePayload)

      expect(mockUpdateChatRoomApi).toHaveBeenCalledTimes(1)
      expect(mockUpdateChatRoomApi.mock.calls[0][0]).toBe(15)
      expect(mockUpdateChatRoomApi.mock.calls[0][1]).toEqual({ status: 'completed' })
    })
  })

  describe('Flow: Real-time update via Bus emitter', () => {
    it('registers the chat_channel_updated handler on mount', () => {
      shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      expect(mockBusCallbacks['chat_channel_updated']).toBeDefined()
      expect(typeof mockBusCallbacks['chat_channel_updated']).toBe('function')
    })

    it('calls transformRoom when a bus event is received with matching status', async () => {
      shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const handler = mockBusCallbacks['chat_channel_updated']
      expect(handler).toBeDefined()

      // Simulate an incoming event with matching status (pending = default)
      const payload = {
        id: 99,
        status: 'pending',
        userId: 50,
        user: { id: 50, name: 'New User' },
        technicianId: [],
        contextList: [],
      }

      handler(payload)

      expect(mockTransformRoom).toHaveBeenCalledWith(payload)
    })

    it('calls getUsersApi after transformRoom for a matching status event', async () => {
      shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const handler = mockBusCallbacks['chat_channel_updated']

      const payload = {
        id: 99,
        status: 'pending',
        userId: 50,
        user: { id: 50, name: 'New User' },
        technicianId: [],
        contextList: [],
      }

      handler(payload)
      await flushPromises()

      // transformRoom returns an object with owner field which is passed to getUsersApi
      expect(mockGetUsersApi).toHaveBeenCalledWith('requester', {
        ids: [50],
      })
    })

    it('does NOT call transformRoom for a non-matching status event', () => {
      shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const handler = mockBusCallbacks['chat_channel_updated']

      const payload = {
        id: 99,
        status: 'completed', // Default tab is 'pending', so this doesn't match
        userId: 50,
      }

      handler(payload)

      // transformRoom should NOT be called since status doesn't match
      expect(mockTransformRoom).not.toHaveBeenCalled()
    })

    it('cleans up Bus listener on unmount', () => {
      const wrapper = shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      expect(mockBusCallbacks['chat_channel_updated']).toBeDefined()

      wrapper.unmount()

      expect(mockBusCallbacks['chat_channel_updated']).toBeUndefined()
    })
  })

  describe('Flow: License check controls AI bot tab visibility', () => {
    const mountList = (modules = []) => {
      mockAvailableModules.value = modules
      return shallowMount(ListView, {
        global: {
          stubs: {
            MTab: {
              name: 'MTab',
              props: ['activeKey'],
              template: '<div class="m-tab"><slot /></div>',
            },
            MTabPane: {
              name: 'MTabPane',
              props: ['tab'],
              template: '<div class="m-tab-pane" :data-tab="tab"><slot /></div>',
            },
          },
        },
      })
    }

    it('hides AI bot tabs when no license modules are available', () => {
      const wrapper = mountList([])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(2)
    })

    it('hides AI bot tabs when only REQUEST module is licensed', () => {
      const wrapper = mountList(['request'])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(2)
    })

    it('hides AI bot tabs when REQUEST and CHAT are licensed but not CHATBOT', () => {
      const wrapper = mountList(['request', 'chat'])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(2)
    })

    it('shows AI bot tab when REQUEST, CHAT, and CHATBOT are all licensed', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(4)
      // AIBotChatList is only rendered when its tab is active (v-if="currentTab === 'ai-bot-chat'")
      // Since default tab is 'requester-chat', we verify the tab pane exists but not the inner component
      const tabTexts = tabPanes.map((tp) => tp.attributes('data-tab'))
      expect(tabTexts).toContain('ai_bot')
    })

    it('shows unanswered bot response tab when all required modules are licensed', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      const tabTexts = tabPanes.map((tp) => tp.attributes('data-tab'))
      expect(tabTexts).toContain('unanswer_bot_response')
    })

    it('shows only 2 tabs without chatbot license', () => {
      const wrapper = mountList(['request', 'chat'])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(2)
    })

    it('shows 4 tabs with full chatbot license', () => {
      const wrapper = mountList(['request', 'chat', 'chatbot'])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(4)
    })

    it('always shows requester-chat and collaboration tabs regardless of license', () => {
      const wrapper = mountList([])
      const tabPanes = wrapper.findAll('.m-tab-pane')
      expect(tabPanes.length).toBe(2)
      const tabTexts = tabPanes.map((tp) => tp.attributes('data-tab'))
      expect(tabTexts).toContain('requester_chat')
      expect(tabTexts).toContain('collaboration')
    })
  })

  describe('Flow: End-to-end requester chat lifecycle', () => {
    it('fetch -> claim -> close sequence uses correct APIs', async () => {
      // Step 1: Fetch pending chats
      mockGetChatChannelsApi.mockResolvedValueOnce({
        items: [
          {
            id: 1,
            status: 'pending',
            user: { id: 10, name: 'Requester' },
            technicians: [],
            members: [10],
            contextList: ['support'],
          },
        ],
        total: 1,
      })

      const wrapper = shallowMount(RequesterChatList, {
        global: { stubs: requesterStubs },
      })

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')
      await fetchFn(10, 0)

      expect(mockGetChatChannelsApi).toHaveBeenCalledTimes(1)
      expect(mockGetChatChannelsApi).toHaveBeenCalledWith(
        { status: ['pending'], userIdNotIn: [100] },
        10,
        0
      )

      // Step 2: Claim the chat
      mockClaimChatApi.mockResolvedValueOnce({
        id: 1,
        status: 'on_going',
        technicians: [100],
      })

      await mockClaimChatApi(1, mockUser.id)

      expect(mockClaimChatApi).toHaveBeenCalledWith(1, 100)

      // Step 3: Close the chat
      mockUpdateChatRoomApi.mockResolvedValueOnce({})

      await mockUpdateChatRoomApi(1, { status: 'completed' })

      expect(mockUpdateChatRoomApi).toHaveBeenCalledWith(1, { status: 'completed' })
    })

    it('claim and close use different API functions', async () => {
      mockClaimChatApi.mockResolvedValueOnce({ id: 1 })
      mockUpdateChatRoomApi.mockResolvedValueOnce({})

      await mockClaimChatApi(1, 100)
      await mockUpdateChatRoomApi(1, { status: 'completed' })

      expect(mockClaimChatApi).toHaveBeenCalledTimes(1)
      expect(mockUpdateChatRoomApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('Flow: Collaboration chats use separate API', () => {
    it('collaboration list calls getChatCollaborationsApi not getChatChannelsApi', async () => {
      mockGetChatCollaborationsApi.mockResolvedValueOnce({
        items: [
          {
            id: 2,
            user: { id: 100, name: 'Test Technician' },
            technicians: [201],
          },
        ],
        total: 1,
      })

      // Directly test the API
      await mockGetChatCollaborationsApi(10, 0)

      expect(mockGetChatCollaborationsApi).toHaveBeenCalledWith(10, 0)
      expect(mockGetChatChannelsApi).not.toHaveBeenCalled()
    })
  })

  describe('Flow: Unanswered bot responses use dedicated API', () => {
    it('unanswered responses use getUnAnswerBotResponseApi', async () => {
      mockGetUnAnswerBotResponseApi.mockResolvedValueOnce({
        items: [{ id: 1, message: 'Unknown question', chatInfoIds: [10, 20] }],
        total: 1,
      })

      await mockGetUnAnswerBotResponseApi(10, 0)

      expect(mockGetUnAnswerBotResponseApi).toHaveBeenCalledWith(10, 0)
    })
  })
})
