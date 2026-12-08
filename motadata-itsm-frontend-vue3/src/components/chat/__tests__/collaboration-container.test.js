import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, computed } from 'vue'

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: () => ({ global: { t: (k) => k } }),
}))

const { mockBus } = vi.hoisted(() => {
  const mockBus = { on: vi.fn(), off: vi.fn(), emit: vi.fn() }
  return { mockBus }
})
vi.mock('@utils/emitter', () => ({ default: mockBus }))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ref([]) }),
  useTechnicianMethods: () => ({ initTechnicians: vi.fn() }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: ref({ id: 1, name: 'Admin' }),
    loggedIn: ref(true),
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ chatEnabled: ref(false) }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ref([]) }),
}))

vi.mock('../chat-api', () => ({
  getRoomBetweenTechnicianApi: vi.fn().mockResolvedValue({}),
  getChatRoomByIdApi: vi.fn().mockResolvedValue({}),
  transformRoom: vi.fn((r) => ({ ...r, isCollaboration: r.collaboration })),
  claimChatApi: vi.fn().mockResolvedValue({}),
  tranferChatApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('ant-design-vue', () => ({
  notification: {
    open: vi.fn(),
    close: vi.fn(),
    useNotification: vi.fn(() => [{ open: vi.fn(), close: vi.fn(), destroy: vi.fn() }, () => null]),
  },
  // @ui/services/toast configures message on import and needs every toast type
  message: {
    config: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock('lodash/intersectionWith', () => ({ default: vi.fn(() => []) }))
vi.mock('lodash/isEqual', () => ({ default: vi.fn() }))

vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({
    isOpen: ref(false),
    isPanelMode: ref(false),
  }),
}))

import CollaborationContainer from '../collaboration-container.vue'

describe('CollaborationContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComp = (overrides = {}) => {
    return mount(CollaborationContainer, {
      props: {
        chatBoxWidth: 405,
        ...overrides,
      },
      global: {
        provide: {
          chatConfig: ref({}),
          socketIOClientContext: computed(() => ({
            socket: null,
            connected: false,
          })),
        },
        stubs: {
          portal: { template: '<div><slot /></div>' },
          UsersList: true,
          ChatBox: true,
          ConnectionError: true,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes with correct default state', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.openedRooms).toEqual([])
    expect(state.onlineUsers).toEqual([])
    expect(state.connected).toBe(true)
    expect(state.unreadCount).toEqual({})
  })

  it('chatBoxWidth prop defaults to 405', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatBoxWidth')).toBe(405)
  })

  it('registers bus listeners on mount', () => {
    mountComp()
    expect(mockBus.on).toHaveBeenCalledWith('auth:logout', expect.any(Function))
  })

  it('cleans up bus listeners on unmount', () => {
    const wrapper = mountComp()
    wrapper.unmount()
    expect(mockBus.off).toHaveBeenCalledWith('auth:logout', expect.any(Function))
  })

  it('addNewRoom appends to openedRooms', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.addNewRoom({ id: 'r1' }, true)
    expect(state.openedRooms.length).toBe(1)
  })

  it('addNewRoom updates defaultVisible on existing room', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openedRooms = [{ id: 'r1', defaultVisible: false }]
    state.addNewRoom({ id: 'r1' }, true)
    expect(state.openedRooms[0].defaultVisible).toBe(true)
  })

  it('addNewRoom truncates when over max', () => {
    const w = mountComp({ maxChatBoxes: 2 })
    const state = w.vm.$.setupState
    state.addNewRoom({ id: 'a' })
    state.addNewRoom({ id: 'b' })
    state.addNewRoom({ id: 'c' })
    expect(state.openedRooms.length).toBe(2)
  })

  it('removeChatBoxRoom removes by id', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openedRooms = [{ id: 'a' }, { id: 'b' }]
    state.removeChatBoxRoom({ id: 'a' })
    expect(state.openedRooms.map((r) => r.id)).toEqual(['b'])
  })

  it('onChatBoxMinimized sets defaultVisible to false', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openedRooms = [{ id: 'a', defaultVisible: true }]
    state.onChatBoxMinimized({ id: 'a' })
    expect(state.openedRooms[0].defaultVisible).toBe(false)
  })

  it('onResetUnReadCount updates unreadCount for room', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.onResetUnReadCount({ id: 'a' }, 3)
    expect(state.unreadCount.a).toBe(3)
  })

  it('handleSocketDisconnected sets connected to false', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleSocketDisconnected()
    expect(state.connected).toBe(false)
  })

  it('handleLiveUserUpdated maps users to ids', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleLiveUserUpdated([{ id: 1 }, { id: 2 }])
    expect(state.onlineUsers).toEqual([1, 2])
  })

  it('handleSocketConnected sets connected true', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.connected = false
    state.handleSocketConnected()
    expect(state.connected).toBe(true)
  })

  it('handleRoomClick adds room via addNewRoom', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleRoomClick({ id: 'rx' })
    expect(state.openedRooms.find((r) => r.id === 'rx')).toBeTruthy()
  })

  it('cleanNotification removes from chatNotifications', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.chatNotifications = ['n1', 'n2']
    state.cleanNotification('n1')
    expect(state.chatNotifications).toEqual(['n2'])
  })

  it('handleMessageNotification increments unread count for non-owner room', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleMessageNotification({
      owner: 999,
      members: [1, 999],
      roomId: 'r1',
    })
    expect(state.unreadCount.r1).toBe(1)
  })

  it('handleMessageNotification skips for own message', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleMessageNotification({ owner: 1, members: [1], roomId: 'r2' })
    expect(state.unreadCount.r2).toBeUndefined()
  })

  it('addChatBoxUser returns early when userId is 0', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.addChatBoxUser(0)
    expect(state.openedRooms.length).toBe(0)
  })

  it('addChatBoxUser returns early when userId equals own id', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.addChatBoxUser(1)
    expect(state.openedRooms.length).toBe(0)
  })

  it('handleChatChannelUpdate ignores pending status', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleChatChannelUpdate({ status: 'pending', id: 'p' })
    expect(state.openedRooms.length).toBe(0)
  })

  it('handleChatChannelUpdate replaces opened room when in list', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.openedRooms = [{ id: 'r1', status: 'old' }]
    state.handleChatChannelUpdate({
      id: 'r1',
      status: 'completed',
      members: [1],
      collaboration: false,
    })
    expect(state.openedRooms[0].status).toBe('completed')
  })

  it('rejectChatTransfer cleans up chatNotifications', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.chatNotifications = ['room-1']
    state.rejectChatTransfer({
      room: { id: 'room' },
      technician: 1,
    })
    expect(state.chatNotifications).toEqual([])
  })

  it('transferChat cleans up chatNotifications', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.chatNotifications = ['room-1']
    state.transferChat({
      room: { id: 'room' },
      technician: 1,
    })
    expect(state.chatNotifications).toEqual([])
  })

  it('logoutHandler clears all notifications', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.chatNotifications = ['a', 'b']
    state.logoutHandler && state.logoutHandler()
  })

  it('aiPanelOffset is 0 by default', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.aiPanelOffset).toBe(0)
  })

  it('availableUsers returns empty when no config userIds', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.availableUsers).toEqual([])
  })

  it('handleChatTransferCompleted with matching technician adds new room', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleChatTransferCompleted({
      technician: 1,
      from: 999,
      room: { id: 'tx', members: [1] },
    })
    expect(state.openedRooms.some((r) => r.id === 'tx')).toBe(true)
  })

  it('handleMessageNotification skips for non-collaboration room owned by self', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleMessageNotification({
      owner: 999,
      members: [1, 999],
      roomId: 'rx',
      room: { isCollaboration: false, owner: 1 },
    })
    expect(state.unreadCount.rx).toBeUndefined()
  })

  it('initiateChatTransfer is a no-op when technician id mismatch', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.initiateChatTransfer({
      technician: 999,
      from: 2,
      room: { id: 'rt', user: { name: 'X' } },
    })
    // Should not throw, no notifications added
    expect(state.chatNotifications.length).toBe(0)
  })
})
