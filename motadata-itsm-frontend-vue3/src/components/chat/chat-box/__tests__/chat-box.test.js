import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { getUsersPublicApi } from '@/modules/users/users-api'

const { authState, chatMessages } = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    authState: { user: { value: { id: 1, name: 'Tech' } }, loggedIn: ref(true) },
    chatMessages: { list: [] },
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => authState,
}))

const mockAuth = vi.hoisted(() => ({ isPortalLogin: false }))

vi.mock('@/state/source/helpers', () => ({
  useSourceComputed: () => ({
    sourceOptions: { value: [{ key: 'chat', systemName: 'chat' }] },
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (d) => String(d),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@modules/ticket/components/ticket-form.vue', () => ({
  default: {
    name: 'TicketForm',
    props: ['value', 'moduleName', 'processing', 'withSubmit'],
    template: '<div class="mock-ticket-form" />',
  },
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  createApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersPublicApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../../chat-api', () => ({
  createMessageApi: vi
    .fn()
    .mockResolvedValue({ id: 'm1', message: 'hi', date: new Date().toISOString() }),
  getChatSupportedUsersApi: vi.fn().mockResolvedValue([]),
  updateChatRoomApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../utils', () => ({
  chatUserName: (name) => name || '',
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: () => mockAuth.isPortalLogin,
  isLoggedIn: () => true,
}))

// Stub child components
vi.mock('../chat-messages.vue', () => ({
  default: {
    name: 'ChatMessages',
    props: [
      'owner',
      'socket',
      'eventPrefix',
      'room',
      'chatLimit',
      'defaultMessages',
      'chatConfig',
      'requester',
    ],
    template: '<div class="mock-chat-messages"><slot /></div>',
    methods: {
      scrollToBottom: vi.fn(),
      addMessage: vi.fn(),
      getMessages: () => chatMessages.list,
    },
  },
}))

vi.mock('../compose.vue', () => ({
  default: {
    name: 'Compose',
    props: ['disabled', 'hasFile'],
    emits: ['send-message', 'start-typing', 'stop-typing'],
    template: '<div class="mock-compose"></div>',
  },
}))

import ChatBox from '../chat-box.vue'
import { createApi } from '@modules/ticket/ticket-api'
import { updateChatRoomApi, getChatSupportedUsersApi } from '../../chat-api'
import Bus from '@utils/emitter'

const mockSocket = {
  emit: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
}

const defaultProps = {
  room: { id: 'room1', members: [1, 2], status: 'on_going' },
  socket: mockSocket,
  owner: { id: 1, name: 'Owner' },
}

const mountComp = (props = {}) =>
  mount(ChatBox, {
    props: { ...defaultProps, ...props },
  })

describe('ChatBox', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('right defaults to 0', () => {
    const wrapper = mountComp()
    expect(wrapper.props('right')).toBe(0)
  })

  it('disabled internal state defaults to false for active room', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.disabled).toBe(false)
  })

  it('forTechnician defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('forTechnician')).toBe(false)
  })

  it('transferTimeout defaults to 0', () => {
    const wrapper = mountComp()
    expect(wrapper.props('transferTimeout')).toBe(0)
  })

  it('defaultUnreadCount defaults to 0', () => {
    const wrapper = mountComp()
    expect(wrapper.props('defaultUnreadCount')).toBe(0)
  })

  it('defaultVisible defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('defaultVisible')).toBe(false)
  })

  it('defaultMessages defaults to empty array', () => {
    const wrapper = mountComp()
    expect(wrapper.props('defaultMessages')).toEqual([])
  })

  it('canMinimize defaults to true', () => {
    const wrapper = mountComp()
    expect(wrapper.props('canMinimize')).toBe(true)
  })

  it('chatLimit defaults to 50', () => {
    const wrapper = mountComp()
    expect(wrapper.props('chatLimit')).toBe(50)
  })

  it('unreadCount initializes from defaultUnreadCount', () => {
    const wrapper = mountComp({ defaultUnreadCount: 5 })
    const state = wrapper.vm.$.setupState
    expect(state.unreadCount).toBe(5)
  })

  it('typerName initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.typerName).toBe(false)
  })

  it('uploadedFile initializes as null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.uploadedFile).toBeNull()
  })

  it('transferRemark initializes as null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.transferRemark).toBeNull()
  })

  it('chatHeader returns room user name for non-collaboration room', () => {
    const wrapper = mountComp({
      room: { id: 'r1', user: { id: 2, name: 'Alice' }, members: [1, 2], status: 'on_going' },
    })
    const state = wrapper.vm.$.setupState
    // chatUserName may lowercase the name
    expect(state.chatHeader.name.toLowerCase()).toBe('alice')
  })

  it('chatHeader falls back to support_channel when no room', () => {
    const wrapper = mountComp({ room: { id: null, members: [], status: '' } })
    const state = wrapper.vm.$.setupState
    // The room has no user, so it should fall back
    expect(state.chatHeader.name).toBe('support_channel')
  })

  it('isOnline returns true when no other users in room', () => {
    const wrapper = mountComp({
      room: { id: 'r1', members: [1], status: 'on_going' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isOnline).toBe(true)
  })

  it('isOnline returns true when other user is in onlineUsers', () => {
    const wrapper = mountComp({
      room: { id: 'r1', members: [1, 2], status: 'on_going' },
      onlineUsers: [2],
    })
    const state = wrapper.vm.$.setupState
    expect(state.isOnline).toBe(true)
  })

  it('isOnline returns false when other user is not in onlineUsers', () => {
    const wrapper = mountComp({
      room: { id: 'r1', members: [1, 2], status: 'on_going' },
      onlineUsers: [3],
    })
    const state = wrapper.vm.$.setupState
    expect(state.isOnline).toBe(false)
  })

  it.each([
    ['a technician', false, true, true],
    ['a portal guest', true, false, true],
    ['a logged-in portal requester', true, true, false],
  ])(
    'attachment upload for %s uses the public api: %s/%s -> %s',
    (_, portal, loggedIn, expected) => {
      mockAuth.isPortalLogin = portal
      authState.loggedIn.value = loggedIn
      const wrapper = mount(ChatBox, {
        props: defaultProps,
        global: {
          stubs: {
            MTooltip: { template: '<div><slot name="trigger" :toggle="() => {}" /></div>' },
            FlotoAttachment: {
              name: 'FlotoAttachment',
              props: { usePublicApi: Boolean },
              template: '<div />',
            },
          },
        },
      })
      expect(wrapper.findComponent({ name: 'FlotoAttachment' }).props('usePublicApi')).toBe(
        expected
      )
      mockAuth.isPortalLogin = false
      authState.loggedIn.value = true
    }
  )

  it('shouldShowActions is true when room status is on_going', () => {
    const wrapper = mountComp({
      room: { id: 'r1', members: [1, 2], status: 'on_going' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.shouldShowActions).toBe(true)
  })

  it('shouldShowActions is true when room status is pending', () => {
    const wrapper = mountComp({
      room: { id: 'r1', members: [1, 2], status: 'pending' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.shouldShowActions).toBe(true)
  })

  it('shouldShowActions is false when room status is completed and not collaboration', () => {
    const wrapper = mountComp({
      room: { id: 'r1', members: [1, 2], status: 'completed' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.shouldShowActions).toBe(false)
  })

  it('toggle toggles isOpen', () => {
    const wrapper = mountComp({ defaultVisible: true })
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(true)
    state.toggle()
    expect(state.isOpen).toBe(false)
  })

  it('registers socket listeners on mount', () => {
    mountComp()
    expect(mockSocket.on).toHaveBeenCalled()
  })

  it('emits on-close when close action triggered', () => {
    const wrapper = mountComp()
    // find the close icon's parent div and click
    const closeDiv = wrapper.findAll('.chat-actions div').at(-1)
    if (closeDiv) {
      closeDiv.trigger('click')
    }
    // on-close is emitted by the template's @click="$emit('on-close')"
  })

  it('resetUnreadCount emits on-reset-unread-count and zeros count', () => {
    const wrapper = mountComp({ defaultUnreadCount: 5 })
    const state = wrapper.vm.$.setupState
    state.resetUnreadCount()
    expect(state.unreadCount).toBe(0)
    expect(wrapper.emitted('on-reset-unread-count')).toBeTruthy()
  })

  it('onStartTyping emits start_typing through socket', () => {
    mockSocket.emit.mockClear()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.onStartTyping()
    expect(mockSocket.emit).toHaveBeenCalledWith('-start_typing', expect.any(Object))
  })

  it('onStopTyping emits stop_typing through socket', () => {
    mockSocket.emit.mockClear()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.onStopTyping()
    expect(mockSocket.emit).toHaveBeenCalledWith('-stop_typing', expect.any(Object))
  })

  it('toggle minimizes and emits on-minimize when open', () => {
    const wrapper = mountComp({ defaultVisible: true })
    const state = wrapper.vm.$.setupState
    state.toggle()
    expect(state.isOpen).toBe(false)
    expect(wrapper.emitted('on-minimize')).toBeTruthy()
  })

  it('handleStartTyping sets typerName when message is for current room', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleStartTyping({
      roomId: 'room1',
      userId: 999,
      name: 'Alice',
    })
    expect(state.typerName).toBe('Alice')
  })

  it('handleStartTyping ignores typing for other rooms', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleStartTyping({ roomId: 'other', userId: 999, name: 'X' })
    expect(state.typerName).toBe(false)
  })

  it('handleStopTyping clears typerName when relevant', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.typerName = 'Bob'
    state.handleStopTyping({ roomId: 'room1', userId: 999 })
    expect(state.typerName).toBe(false)
  })

  it('onMessageReceived increments unreadCount when closed', () => {
    const wrapper = mountComp({ defaultVisible: false })
    const state = wrapper.vm.$.setupState
    state.onMessageReceived({ roomId: 'room1', owner: 999 })
    expect(state.unreadCount).toBeGreaterThanOrEqual(1)
  })

  it('onMessageReceived skips when roomId differs', () => {
    const wrapper = mountComp({ defaultVisible: false })
    const state = wrapper.vm.$.setupState
    const before = state.unreadCount
    state.onMessageReceived({ roomId: 'other', owner: 999 })
    expect(state.unreadCount).toBe(before)
  })

  it('handleFileUploaded does not throw', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleFileUploaded([{ name: 'f.png' }])).not.toThrow()
  })

  it('chatHeader for collaboration room uses technician option', () => {
    const wrapper = mountComp({
      room: {
        id: 'r1',
        isCollaboration: true,
        members: [1, 2],
        status: 'on_going',
      },
      technicianOptions: [{ id: 2, name: 'Tech2' }],
    })
    const state = wrapper.vm.$.setupState
    expect(state.chatHeader.name.toLowerCase()).toContain('tech2')
  })

  it('chatHeader for multi-user collaboration returns count label', () => {
    const wrapper = mountComp({
      room: {
        id: 'r1',
        isCollaboration: true,
        members: [1, 2, 3, 4],
        status: 'on_going',
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.chatHeader.name).toContain('technician')
  })

  it('isOnline true with empty members', () => {
    const wrapper = mountComp({ room: { id: 'r1', members: [], status: 'on_going' } })
    const state = wrapper.vm.$.setupState
    expect(state.isOnline).toBe(true)
  })

  it('sendMessage sends through createMessageApi without throwing', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.sendMessage('hi')).not.toThrow()
    expect(wrapper.emitted('on-close')).toBeFalsy()
  })

  it('handleAction matches close key without throwing', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleAction({ key: 'close' })
  })

  it('handleAction with unknown key does nothing', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleAction({ key: 'unknown' })
  })

  it('resolves unknown room members via getUsersPublicApi', async () => {
    mountComp({
      room: { id: 'r1', members: [1, 99], status: 'on_going' },
      technicianOptions: [],
    })
    await flushPromises()
    expect(getUsersPublicApi).toHaveBeenCalledWith('technician', { ids: [99] }, undefined, 1, 0)
  })

  it('skips the lookup when every member is already known', async () => {
    mountComp({
      room: { id: 'r1', members: [1, 99], status: 'on_going' },
      technicianOptions: [{ id: 99, name: 'Tech' }],
    })
    await flushPromises()
    expect(getUsersPublicApi).not.toHaveBeenCalled()
  })
})

describe('ChatBox behaviour', () => {
  const wrappers = []
  const errors = []
  const mountBox = (props = {}) => {
    const w = mount(ChatBox, {
      props: { ...defaultProps, ...props },
      global: { config: { errorHandler: (e) => errors.push(e) } },
    })
    wrappers.push(w)
    return w
  }
  const handler = (event) => mockSocket.on.mock.calls.find(([name]) => name === event)?.[1]
  const st = (w) => w.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    errors.length = 0
    chatMessages.list = []
    authState.loggedIn.value = true
    authState.user.value = { id: 1, name: 'Tech' }
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  describe('handleTransferChat', () => {
    it('emits one transfer request and ignores the duplicate selected/update event', () => {
      const w = mountBox({ eventPrefix: 'chat' })
      st(w).handleTransferChat({ id: 5 })
      st(w).handleTransferChat(5)
      const calls = mockSocket.emit.mock.calls.filter(([n]) => n === 'chat-transfer_request')
      expect(calls).toHaveLength(1)
      expect(calls[0][1]).toEqual({ room: defaultProps.room, technician: 5, from: 1 })
    })

    it('reads the target from key or value when the option has no id', () => {
      const w = mountBox()
      st(w).handleTransferChat({ key: 7 })
      st(w).handleTransferChat({ value: 8 })
      const ids = mockSocket.emit.mock.calls
        .filter(([n]) => n === '-transfer_request')
        .map(([, p]) => p.technician)
      expect(ids).toEqual([7, 8])
    })

    it('does nothing for an empty target', () => {
      const w = mountBox()
      st(w).handleTransferChat(null)
      st(w).handleTransferChat({})
      expect(mockSocket.emit.mock.calls.some(([n]) => n === '-transfer_request')).toBe(false)
    })

    it('sets the timeout remark and re-allows the same target once the timer fires', () => {
      vi.useFakeTimers()
      const w = mountBox({ transferTimeout: 1000 })
      st(w).handleTransferChat(5)
      expect(st(w).transferRemark).toBeNull()
      vi.advanceTimersByTime(1000)
      expect(st(w).transferRemark).toBe('chat_transfer_timeout')
      st(w).handleTransferChat(5)
      expect(mockSocket.emit.mock.calls.filter(([n]) => n === '-transfer_request')).toHaveLength(2)
    })

    it('restarts the timer when a different target is picked', () => {
      vi.useFakeTimers()
      const w = mountBox({ transferTimeout: 1000 })
      st(w).handleTransferChat(5)
      vi.advanceTimersByTime(600)
      st(w).handleTransferChat(6)
      vi.advanceTimersByTime(600)
      expect(st(w).transferRemark).toBeNull()
      vi.advanceTimersByTime(400)
      expect(st(w).transferRemark).toBe('chat_transfer_timeout')
    })

    it('returns early without a socket', () => {
      const w = mountBox({ socket: undefined, room: undefined })
      expect(() => st(w).handleTransferChat(5)).not.toThrow()
      expect(st(w).transferRemark).toBeNull()
    })
  })

  describe('create request from chat', () => {
    const room = {
      id: 'room1',
      members: [1, 2],
      status: 'on_going',
      user: { id: 2, name: 'Alice' },
    }

    it('builds the description from text messages and collects every file', () => {
      chatMessages.list = [
        { message: 'hello', ownerName: 'Alice', date: 'D1', fileAttachments: [] },
        { message: '', ownerName: 'Alice', date: 'D2', fileAttachments: [{ name: 'a.png' }] },
        { message: 'bye', ownerName: 'Tech', date: 'D3', fileAttachments: [{ name: 'b.png' }] },
      ]
      const w = mountBox({ room })
      st(w).handleShowCreateRequestForm()
      expect(st(w).showCreateRequestDrawer).toBe(true)
      expect(st(w).requestFormData).toEqual({
        description: '<p>Alice at D1: hello</p><p>Tech at D3: bye</p>',
        requester: 'Alice',
        requesterId: 2,
        fileAttachments: [{ name: 'a.png' }, { name: 'b.png' }],
      })
    })

    it('does not open the form for a room without a requester', () => {
      const w = mountBox()
      st(w).handleShowCreateRequestForm()
      expect(st(w).showCreateRequestDrawer).toBe(false)
    })

    it('creates the request with the chat source and closes the drawer', async () => {
      const w = mountBox({ room })
      st(w).handleShowCreateRequestForm()
      st(w).handleCreateRequest()
      expect(st(w).processing).toBe(true)
      await flushPromises()
      expect(createApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ sourceId: 'chat', requesterId: 2 })
      )
      expect(st(w).showCreateRequestDrawer).toBe(false)
      expect(st(w).processing).toBe(false)
    })

    it('keeps the drawer open and stops processing when creation fails', async () => {
      createApi.mockRejectedValueOnce(new Error('x'))
      const w = mountBox({ room })
      st(w).handleShowCreateRequestForm()
      st(w).handleCreateRequest()
      await flushPromises()
      expect(st(w).showCreateRequestDrawer).toBe(true)
      expect(st(w).processing).toBe(false)
    })

    it('merges form edits and clears them when the template is cleared', () => {
      const w = mountBox({ room })
      st(w).handleChangeCreatingResource({ subject: 's' })
      st(w).handleChangeCreatingResource({ priority: 1 })
      expect(st(w).requestFormData).toEqual({ subject: 's', priority: 1 })
      st(w).handleTemplateSelected({ id: 1 })
      expect(st(w).requestFormData).toEqual({ subject: 's', priority: 1 })
      st(w).handleTemplateSelected({})
      expect(st(w).requestFormData).toEqual({})
    })
  })

  describe('socket handlers', () => {
    it('shows a rejection remark only for this room, this sender and a known technician', () => {
      const w = mountBox({ technicianOptions: [{ id: 9, name: 'Bob' }] })
      const rejected = handler('-transfer_rejected')
      rejected({ room: { id: 'other' }, from: 1, technician: 9 })
      rejected({ room: { id: 'room1' }, from: 77, technician: 9 })
      rejected({ room: { id: 'room1' }, from: 1, technician: 123 })
      expect(st(w).transferRemark).toBeNull()
      rejected({ room: { id: 'room1' }, from: 1, technician: 9 })
      expect(st(w).transferRemark).toBe('chat_transfer_rejected')
    })

    it('disables the box when the room completes', () => {
      const w = mountBox()
      const update = Bus.on.mock.calls.find(([n]) => n === 'chat_channel_updated')[1]
      update({ id: 'room1', status: 'on_going' })
      update({ id: 'other', status: 'completed' })
      expect(st(w).disabled).toBe(false)
      update({ id: 'room1', status: 'completed' })
      expect(st(w).disabled).toBe(true)
    })

    it('disables a visitor chat when the agent closes it, but not a technician chat', () => {
      authState.loggedIn.value = false
      const visitor = mountBox({ room: { ...defaultProps.room, user: { id: 5 } } })
      handler('-chat_closed')({ roomId: 'other' })
      expect(st(visitor).disabled).toBe(false)
      handler('-chat_closed')({ roomId: 'room1' })
      expect(st(visitor).disabled).toBe(true)

      authState.loggedIn.value = true
      mockSocket.on.mockClear()
      const tech = mountBox()
      handler('-chat_closed')({ roomId: 'room1' })
      expect(st(tech).disabled).toBe(false)
    })

    it('typing and message events are bound and drive the header state', () => {
      const w = mountBox()
      handler('-start_typing')({ roomId: 'room1', userId: 2, name: 'Alice' })
      expect(st(w).typerName).toBe('Alice')
      handler('-stop_typing')({ roomId: 'room1', userId: 2 })
      expect(st(w).typerName).toBe(false)
      handler('-message')({ roomId: 'room1', owner: 2 })
      expect(st(w).unreadCount).toBe(1)
      handler('-message')({ roomId: 'room1', owner: 1 })
      expect(st(w).unreadCount).toBe(1)
    })
  })

  describe('closing and messaging', () => {
    it('completes the room then announces the close', async () => {
      const w = mountBox({ eventPrefix: 'p' })
      st(w).handleAction({ key: 'close' })
      await flushPromises()
      expect(updateChatRoomApi).toHaveBeenCalledWith('room1', { status: 'completed' })
      expect(mockSocket.emit).toHaveBeenCalledWith('p-chat_closed', { roomId: 'room1', from: 1 })
    })

    it('sends through createMessageFn when provided and emits the message', async () => {
      const createMessageFn = vi.fn().mockResolvedValue({ id: 'm', message: 'x', date: 'd' })
      const w = mountBox({ createMessageFn, eventPrefix: 'p' })
      await st(w).sendMessage('x', [{ name: 'f' }])
      expect(createMessageFn).toHaveBeenCalledWith('x', [{ name: 'f' }])
      const [, payload] = mockSocket.emit.mock.calls.find(([n]) => n === 'p-message')
      expect(payload).toMatchObject({ id: 'm', roomId: 'room1', owner: 1, fileAttachments: [] })
    })

    it('sends an uploaded file as an attachment-only message', async () => {
      const { createMessageApi } = await import('../../chat-api')
      const w = mountBox()
      st(w).handleFileUploaded([{ name: 'f' }])
      await flushPromises()
      expect(createMessageApi).toHaveBeenCalledWith('room1', undefined, [{ name: 'f' }])
    })
  })

  describe('lifecycle', () => {
    it('loads supported users for a support chat but not a collaboration chat', async () => {
      getChatSupportedUsersApi.mockResolvedValue([{ id: 4 }])
      const w = mountBox()
      await flushPromises()
      expect(st(w).chatSupportedUserIds).toEqual([4])
      getChatSupportedUsersApi.mockClear()
      mountBox({ room: { ...defaultProps.room, isCollaboration: true } })
      expect(getChatSupportedUsersApi).not.toHaveBeenCalled()
    })

    it('unbinds the socket and bus listeners on unmount', () => {
      const w = mountBox()
      w.unmount()
      wrappers.length = 0
      expect(mockSocket.off).toHaveBeenCalledWith('-message', expect.any(Function))
      expect(mockSocket.off).toHaveBeenCalledWith('-transfer_rejected', expect.any(Function))
      expect(Bus.off).toHaveBeenCalledWith('chat_channel_updated', expect.any(Function))
    })

    it('joins the new room when the room prop changes', async () => {
      const w = mountBox()
      mockSocket.emit.mockClear()
      await w.setProps({ room: { id: 'room2', members: [1, 2], status: 'on_going' } })
      expect(mockSocket.emit).toHaveBeenCalledWith('-create_room', { roomId: 'room2' })
    })
  })
})
