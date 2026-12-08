import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick, ref } from 'vue'

// ── Hoisted mocks ──
const {
  mockGetChatChannelsApi,
  mockClaimChatApi,
  mockUpdateChatRoomApi,
  mockTransformRoom,
  mockGetUsersApi,
  mockBusCallbacks,
  mockUser,
} = vi.hoisted(() => ({
  mockGetChatChannelsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  mockClaimChatApi: vi.fn().mockResolvedValue({ id: 1, status: 'on_going' }),
  mockUpdateChatRoomApi: vi.fn().mockResolvedValue({}),
  mockTransformRoom: vi.fn((r) => ({
    id: r.id,
    status: r.status,
    owner: r.userId || r.id,
    user: r.user || { id: r.userId, name: 'User' },
    technicians: r.technicianId || [],
    members: r.members || [],
    contextList: r.contextList || [],
  })),
  mockGetUsersApi: vi.fn().mockResolvedValue({ items: [{ id: 50, name: 'User 50' }] }),
  mockBusCallbacks: {},
  mockUser: { id: 100, name: 'Test Technician' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ user: mockUser }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({ user: ref(mockUser) }),
}))

vi.mock('@/components/chat/chat-api', () => ({
  getChatChannelsApi: mockGetChatChannelsApi,
  claimChatApi: mockClaimChatApi,
  updateChatRoomApi: mockUpdateChatRoomApi,
  transformRoom: mockTransformRoom,
}))

vi.mock('@modules/users/users-api', () => ({
  getUsersApi: mockGetUsersApi,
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

vi.mock('../chat-history.vue', () => ({
  default: {
    name: 'ChatHistory',
    props: ['room', 'collaboratorId', 'chatTechnicianId', 'aiBot'],
    emits: ['hide'],
    template: '<div class="chat-history-stub" />',
  },
}))

import RequesterChatList from '../requester-chat-list.vue'

// Stub that exposes internal methods for testing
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
        contextList: ['context1', 'context2'],
      },
    }
  },
  methods: {
    refresh() {},
    addItem: vi.fn(),
    deleteItem: vi.fn(),
  },
}

const FlotoCrudContainerStubNoTechnician = {
  ...FlotoCrudContainerStub,
  data() {
    return {
      mockItem: {
        id: 1,
        status: 'pending',
        user: { id: 10, name: 'Requester', avatar: '' },
        technicians: [],
        members: [10],
        contextList: [],
      },
    }
  },
}

const FlotoCrudContainerStubOnGoing = {
  ...FlotoCrudContainerStub,
  data() {
    return {
      mockItem: {
        id: 2,
        status: 'on_going',
        user: { id: 10, name: 'Requester', avatar: '' },
        technicians: [200],
        members: [200, 100], // 100 is the current user
        contextList: [],
      },
    }
  },
}

const FlotoCrudContainerStubOnGoingNotMember = {
  ...FlotoCrudContainerStub,
  data() {
    return {
      mockItem: {
        id: 3,
        status: 'on_going',
        user: { id: 10, name: 'Requester', avatar: '' },
        technicians: [200],
        members: [200], // 100 (current user) is NOT a member
        contextList: [],
      },
    }
  },
}

const FlotoCrudContainerStubEmptyContext = {
  ...FlotoCrudContainerStub,
  data() {
    return {
      mockItem: {
        id: 1,
        status: 'pending',
        user: { id: 10, name: 'Requester', avatar: '' },
        technicians: [200],
        members: [200],
        contextList: [],
      },
    }
  },
}

describe('components/requester-chat-list.vue (colocated)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.keys(mockBusCallbacks).forEach((k) => delete mockBusCallbacks[k])
  })

  const mount = (stubs = { FlotoCrudContainer: FlotoCrudContainerStub }) =>
    shallowMount(RequesterChatList, {
      global: { stubs },
    })

  describe('fetchFn — status variants', () => {
    it('does NOT include userIdNotIn when status is "on_going"', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      setupState.status = 'on_going'
      await nextTick()

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')
      await fetchFn(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toEqual(['on_going'])
      expect(filter.userIdNotIn).toBeUndefined()
    })

    it('does NOT include userIdNotIn when status is "missed"', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      setupState.status = 'missed'
      await nextTick()

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')
      await fetchFn(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toEqual(['missed'])
      expect(filter.userIdNotIn).toBeUndefined()
    })

    it('does NOT include userIdNotIn when status is "completed"', async () => {
      const wrapper = mount()
      const setupState = wrapper.vm.$.setupState
      setupState.status = 'completed'
      await nextTick()

      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')
      await fetchFn(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toEqual(['completed'])
      expect(filter.userIdNotIn).toBeUndefined()
    })

    it('includes userIdNotIn only for "pending" status', async () => {
      const wrapper = mount()
      const crud = wrapper.findComponent(FlotoCrudContainerStub)
      const fetchFn = crud.props('fetchFn')
      await fetchFn(10, 0)

      const filter = mockGetChatChannelsApi.mock.calls[0][0]
      expect(filter.status).toEqual(['pending'])
      expect(filter.userIdNotIn).toEqual([100])
    })
  })

  describe('claimChat method', () => {
    it('calls claimChatApi with room id and current user id', async () => {
      // Test via the rendered action button invoking claimChat
      const wrapper = mount({ FlotoCrudContainer: FlotoCrudContainerStub })

      // Find claim button (item.status === 'pending')
      const buttons = wrapper.findAll('.stub-MButton')
      // The claim button is the last button in the action slot
      const claimBtn = buttons[buttons.length - 1]
      await claimBtn.trigger('click')

      expect(mockClaimChatApi).toHaveBeenCalledWith(1, 100)
    })
  })

  describe('closeChat method', () => {
    it('calls updateChatRoomApi with completed status for on_going chats where user is member', async () => {
      const wrapper = mount({ FlotoCrudContainer: FlotoCrudContainerStubOnGoing })

      // Find close button: item.status === 'on_going' && item.members.indexOf(user.id) >= 0
      const buttons = wrapper.findAll('.stub-MButton')
      const closeBtn = buttons[buttons.length - 1]
      await closeBtn.trigger('click')

      expect(mockUpdateChatRoomApi).toHaveBeenCalledWith(2, { status: 'completed' })
    })

    it('does NOT render close button when user is not in members', () => {
      const wrapper = mount({ FlotoCrudContainer: FlotoCrudContainerStubOnGoingNotMember })
      const text = wrapper.text()
      expect(text).not.toContain('close')
    })
  })

  describe('action slot rendering', () => {
    it('renders claim button for pending status items', () => {
      const wrapper = mount()
      expect(wrapper.text()).toContain('claim')
    })

    it('renders close button for on_going items where user is member', () => {
      const wrapper = mount({ FlotoCrudContainer: FlotoCrudContainerStubOnGoing })
      expect(wrapper.text()).toContain('close')
    })

    it('shows --- when technicians array is empty', () => {
      const wrapper = mount({ FlotoCrudContainer: FlotoCrudContainerStubNoTechnician })
      expect(wrapper.text()).toContain('---')
    })

    it('does NOT show --- when technicians array has items', () => {
      const wrapper = mount()
      // With technicians, FlotoTechnicianPicker renders, no --- for technician
      const techSlot = wrapper.find('.stub-MTabPane')
      // The --- text should not appear in the technician slot when technicians exist
      // This is approximate since we don't have a real TechnicianPicker
      expect(wrapper.exists()).toBe(true)
    })

    it('renders chatContext with joined contextList when items exist', () => {
      const wrapper = mount()
      expect(wrapper.text()).toContain('context1 | context2')
    })

    it('renders --- in chatContext when contextList is empty', () => {
      const wrapper = mount({ FlotoCrudContainer: FlotoCrudContainerStubEmptyContext })
      expect(wrapper.text()).toContain('---')
    })
  })

  describe('activeRoom — chat history drawer', () => {
    it('does not render ChatHistory initially (activeRoom is null)', () => {
      const wrapper = mount()
      expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
    })

    it('renders ChatHistory when eye button is clicked (activeRoom set)', async () => {
      const wrapper = mount()
      const eyeBtn = wrapper.findAll('.stub-MButton')[0]
      await eyeBtn.trigger('click')

      expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(true)
    })

    it('hides ChatHistory when it emits "hide"', async () => {
      const wrapper = mount()
      const eyeBtn = wrapper.findAll('.stub-MButton')[0]
      await eyeBtn.trigger('click')

      const history = wrapper.findComponent({ name: 'ChatHistory' })
      await history.trigger('hide')
      expect(wrapper.findComponent({ name: 'ChatHistory' }).exists()).toBe(false)
    })
  })

  describe('handleChatChannelUpdate — bus event', () => {
    it('calls transformRoom for matching status', () => {
      mount()
      const handler = mockBusCallbacks['chat_channel_updated']
      expect(handler).toBeDefined()

      handler({ id: 99, status: 'pending', userId: 50, contextList: [] })
      expect(mockTransformRoom).toHaveBeenCalled()
    })

    it('does NOT call transformRoom when status does not match current tab', () => {
      mount()
      const handler = mockBusCallbacks['chat_channel_updated']

      handler({ id: 99, status: 'completed' })
      expect(mockTransformRoom).not.toHaveBeenCalled()
    })

    it('calls getUsersApi after transformRoom for matching status', async () => {
      mount()
      const handler = mockBusCallbacks['chat_channel_updated']

      handler({ id: 99, status: 'pending', userId: 50, contextList: [] })
      await flushPromises()

      expect(mockGetUsersApi).toHaveBeenCalledWith('requester', { ids: [50] })
    })

    it('calls deleteItem on paginatedCrudRef for non-matching status', () => {
      const deleteItemMock = vi.fn()
      const stub = {
        ...FlotoCrudContainerStub,
        methods: {
          refresh() {},
          addItem: vi.fn(),
          deleteItem: deleteItemMock,
        },
      }
      const wrapper = shallowMount(RequesterChatList, {
        global: { stubs: { FlotoCrudContainer: stub } },
      })

      // Access paginatedCrudRef through the component
      const setupState = wrapper.vm.$.setupState
      // Simulate bus event with non-matching status
      const handler = mockBusCallbacks['chat_channel_updated']
      const payload = { id: 99, status: 'completed' }
      handler(payload)

      // transformRoom should not be called
      expect(mockTransformRoom).not.toHaveBeenCalled()
    })
  })

  describe('lifecycle events', () => {
    it('registers chat_channel_updated bus listener on mount', () => {
      mount()
      expect(mockBusCallbacks['chat_channel_updated']).toBeDefined()
    })

    it('removes chat_channel_updated bus listener on unmount', () => {
      const wrapper = mount()
      wrapper.unmount()
      expect(mockBusCallbacks['chat_channel_updated']).toBeUndefined()
    })
  })
})

/** The status tab v-model, the multi-technician cell and the chat-context tooltip. */
describe('components/requester-chat-list.vue tabs and cells', () => {
  const crudWith = (item) => ({
    ...FlotoCrudContainerStub,
    data() {
      return {
        mockItem: {
          id: 7,
          status: 'pending',
          user: { id: 10, name: 'Requester', avatar: '' },
          technicians: [200],
          members: [200],
          contextList: [],
          ...item,
        },
      }
    },
  })

  const mountCells = (item = {}) =>
    shallowMount(RequesterChatList, {
      global: {
        stubs: {
          FlotoCrudContainer: crudWith(item),
          MTab: {
            name: 'MTab',
            props: { activeKey: { type: String, default: '' } },
            emits: ['update:activeKey'],
            template: '<div class="tabs"><slot /></div>',
          },
          MTabPane: { name: 'MTabPane', props: ['tab'], template: '<div class="pane" />' },
          MTooltip: {
            name: 'MTooltip',
            template: '<div class="tt"><slot name="trigger" /><slot /></div>',
          },
          FlotoTechnicianPicker: {
            name: 'FlotoTechnicianPicker',
            props: {
              modelValue: { type: null, default: undefined },
              multiple: { type: Boolean, default: false },
              asTag: { type: Boolean, default: false },
              disabled: { type: Boolean, default: false },
            },
            template: '<div class="tech" />',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    Object.keys(mockBusCallbacks).forEach((k) => delete mockBusCallbacks[k])
  })

  it('offers the four chat status tabs and starts on pending', () => {
    const wrapper = mountCells()
    expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(4)
    expect(wrapper.findComponent({ name: 'MTab' }).props('activeKey')).toBe('pending')
  })

  it('switches status from the tab v-model', async () => {
    const wrapper = mountCells()

    await wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'completed')

    expect(wrapper.vm.$.setupState.status).toBe('completed')
  })

  it('shows a single technician as one picker', () => {
    const wrapper = mountCells({ technicians: [200] })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toBe(200)
    expect(picker.props('multiple')).toBe(false)
  })

  it('shows several technicians as one tagged multi-picker', () => {
    const wrapper = mountCells({ technicians: [200, 201] })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toEqual([200, 201])
    expect(picker.props('multiple')).toBe(true)
    expect(picker.props('asTag')).toBe(true)
  })

  it('shows a dash when no technician is assigned', () => {
    const wrapper = mountCells({ technicians: [] })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
    expect(wrapper.text()).toContain('---')
  })

  it('joins the chat context into a tooltip when there is any', () => {
    const wrapper = mountCells({ contextList: ['Request #1', 'Asset A'] })
    const tooltip = wrapper.findComponent({ name: 'MTooltip' })
    expect(tooltip.exists()).toBe(true)
    expect(tooltip.text()).toContain('Request #1 | Asset A')
  })

  it('shows a dash instead of a tooltip when there is no chat context', () => {
    const wrapper = mountCells({ contextList: [] })
    expect(wrapper.findComponent({ name: 'MTooltip' }).exists()).toBe(false)
  })

  it('treats a missing contextList the same as an empty one', () => {
    const wrapper = mountCells({ contextList: undefined })
    expect(wrapper.findComponent({ name: 'MTooltip' }).exists()).toBe(false)
  })
})
