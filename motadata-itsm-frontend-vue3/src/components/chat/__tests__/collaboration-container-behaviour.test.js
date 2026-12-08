import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, computed, defineComponent, h } from 'vue'

const ctl = vi.hoisted(() => ({
  chatEnabled: null,
  user: null,
  isRtl: null,
  aiOpen: null,
  aiPanel: null,
  notif: null,
  api: {},
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}|${Object.values(p).join(',')}` : k) }),
}))
vi.mock('@utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ref([{ id: 2, name: 'Tech Two' }]) }),
  useTechnicianMethods: () => ({ initTechnicians: vi.fn() }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: ctl.user, isRtl: ctl.isRtl }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ chatEnabled: ctl.chatEnabled }),
}))
vi.mock('../chat-api', () => ({
  getRoomBetweenTechnicianApi: (...a) => ctl.api.between(...a),
  getChatRoomByIdApi: (...a) => ctl.api.byId(...a),
  transformRoom: (r) => ({ ...r, isCollaboration: r.collaboration }),
  claimChatApi: (...a) => ctl.api.claim(...a),
  tranferChatApi: (...a) => ctl.api.transfer(...a),
}))
vi.mock('ant-design-vue', () => ({
  notification: { useNotification: () => [ctl.notif, () => null] },
  message: {
    config: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    info: vi.fn(),
  },
}))
vi.mock('@/components/ai-chatbot/composables/useAiPanelMode', () => ({
  useAiPanelMode: () => ({ isOpen: ctl.aiOpen, isPanelMode: ctl.aiPanel }),
}))

import Bus from '@utils/emitter'
import CollaborationContainer from '../collaboration-container.vue'

const ChatBoxStub = defineComponent({
  name: 'ChatBox',
  props: ['room', 'right', 'defaultVisible', 'defaultUnreadCount', 'disabled'],
  emits: ['on-reset-unread-count', 'on-minimize', 'on-close'],
  setup:
    (p, { slots }) =>
    () =>
      h('div', { class: 'chat-box' }, [slots['connection-error']?.(), slots.default?.()]),
})
const UsersListStub = defineComponent({
  name: 'UsersList',
  props: ['hasCollaboration', 'canSupport', 'onlineUsers', 'right', 'disabled'],
  emits: ['click', 'room-click'],
  setup: () => () => h('div', { class: 'users-list' }),
})

const wrappers = []
const errors = []
let socket

const mountComp = async ({ config = { enabled: true }, props = {}, withSocket = true } = {}) => {
  const chatConfig = ref(config)
  const ctx = ref({
    socket: withSocket ? socket : undefined,
    connected: true,
    eventPrefix: 'p',
  })
  const w = mount(CollaborationContainer, {
    props: { chatBoxWidth: 405, ...props },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      provide: { chatConfig, socketIOClientContext: computed(() => ctx.value) },
      stubs: {
        portal: { template: '<div><slot /></div>' },
        ChatBox: ChatBoxStub,
        UsersList: UsersListStub,
        ConnectionError: { template: '<i class="conn-err" />' },
      },
    },
  })
  w.chatConfig = chatConfig
  w.ctx = ctx
  wrappers.push(w)
  await flushPromises()
  return w
}

const on = (event) => socket.on.mock.calls.find((c) => c[0] === event)?.[1]
const busHandler = (name, i = 0) => Bus.on.mock.calls.filter((c) => c[0] === name)[i][1]
const state = (w) => w.vm.$.setupState

const transferReq = (over = {}) => ({
  technician: 1,
  from: 2,
  room: { id: 'r1', members: [2, 3], user: { name: 'Req' } },
  ...over,
})

describe('CollaborationContainer behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    errors.length = 0
    ctl.chatEnabled = ref(true)
    ctl.user = ref({ id: 1, name: 'Me' })
    ctl.isRtl = ref(false)
    ctl.aiOpen = ref(false)
    ctl.aiPanel = ref(false)
    ctl.notif = { open: vi.fn(), destroy: vi.fn() }
    ctl.api.between = vi.fn().mockResolvedValue({ id: 'rb' })
    ctl.api.byId = vi.fn().mockImplementation((id) => Promise.resolve({ id }))
    ctl.api.claim = vi.fn().mockResolvedValue({})
    ctl.api.transfer = vi.fn().mockResolvedValue({})
    socket = { on: vi.fn(), off: vi.fn(), emit: vi.fn(), disconnect: vi.fn() }
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  describe('buildContainer', () => {
    it('renders nothing when chat is disabled by preference', async () => {
      ctl.chatEnabled = ref(false)
      const w = await mountComp()
      expect(w.find('.users-list').exists()).toBe(false)
    })

    it('renders nothing when the config is disabled', async () => {
      const w = await mountComp({ config: { enabled: false } })
      expect(w.find('.users-list').exists()).toBe(false)
    })

    it('shows the users list and passes collaborationSupport through', async () => {
      const w = await mountComp({ config: { enabled: true, collaborationSupport: true } })
      expect(w.findComponent({ name: 'UsersList' }).props('hasCollaboration')).toBe(true)
    })

    it('rebuilds when the preference is switched off and back on', async () => {
      const w = await mountComp()
      expect(w.find('.users-list').exists()).toBe(true)
      ctl.chatEnabled.value = false
      await flushPromises()
      expect(w.find('.users-list').exists()).toBe(false)
      ctl.chatEnabled.value = true
      await flushPromises()
      expect(w.find('.users-list').exists()).toBe(true)
    })

    it('shifts boxes left by 450 while the AI panel is open, but not in RTL', async () => {
      const w = await mountComp()
      expect(w.findComponent({ name: 'UsersList' }).props('right')).toBe(0)
      ctl.aiOpen.value = true
      ctl.aiPanel.value = true
      await flushPromises()
      expect(w.findComponent({ name: 'UsersList' }).props('right')).toBe(450)
      ctl.isRtl.value = true
      await flushPromises()
      expect(w.findComponent({ name: 'UsersList' }).props('right')).toBe(0)
    })
  })

  describe('socket wiring', () => {
    it('joins with the prefixed event on connect and tracks connection state', async () => {
      const w = await mountComp()
      expect(socket.emit).toHaveBeenCalledWith('p-join', { id: 1, name: 'Me' })
      on('connect_error')()
      await flushPromises()
      expect(state(w).connected).toBe(false)
      expect(w.findComponent({ name: 'UsersList' }).props('disabled')).toBe(true)
      on('connect')()
      expect(state(w).connected).toBe(true)
    })

    it('attaches handlers when the socket arrives after mount', async () => {
      const w = await mountComp({ withSocket: false })
      expect(socket.on).not.toHaveBeenCalled()
      w.ctx.value = { socket, connected: false, eventPrefix: 'p' }
      await flushPromises()
      expect(on('p-live_user_updated')).toBeTypeOf('function')
    })

    it('maps live users to the ones allowed by the config', async () => {
      const w = await mountComp({ config: { enabled: true, userIds: [5] } })
      on('p-live_user_updated')([{ id: 5 }, { id: 6 }])
      await flushPromises()
      expect(state(w).onlineUsers).toEqual([5, 6])
      expect(w.findComponent({ name: 'UsersList' }).props('onlineUsers')).toEqual([5])
    })

    it('unsubscribes and disconnects on unmount', async () => {
      const w = await mountComp()
      w.unmount()
      wrappers.length = 0
      expect(socket.off).toHaveBeenCalledWith('p-transfer_request', expect.any(Function))
      expect(socket.disconnect).toHaveBeenCalled()
      expect(Bus.off).toHaveBeenCalledWith('chat_channel_updated', expect.any(Function))
    })
  })

  describe('handleChatChannelUpdate', () => {
    it('ignores pending rooms', async () => {
      await mountComp()
      busHandler('chat_channel_updated', 0)({ id: 'p', status: 'pending' })
      await flushPromises()
      expect(ctl.api.byId).not.toHaveBeenCalled()
    })

    it('ignores on_going support rooms I own', async () => {
      await mountComp()
      busHandler('chat_channel_updated', 0)({ id: 'o', status: 'on_going', members: [1], owner: 1 })
      await flushPromises()
      expect(ctl.api.byId).not.toHaveBeenCalled()
    })

    it('opens an on_going room I am a member of but do not own', async () => {
      const w = await mountComp()
      busHandler('chat_channel_updated', 0)({ id: 'm', status: 'on_going', members: [1], owner: 9 })
      await flushPromises()
      expect(ctl.api.byId).toHaveBeenCalledWith('m')
      expect(state(w).openedRooms).toEqual([{ id: 'm', defaultVisible: true }])
      expect(w.findComponent({ name: 'ChatBox' }).props('defaultVisible')).toBe(true)
    })

    it('opens an on_going collaboration room I own', async () => {
      const w = await mountComp()
      busHandler(
        'chat_channel_updated',
        0
      )({
        id: 'c',
        status: 'on_going',
        members: [1, 2],
        owner: 1,
        collaboration: true,
      })
      await flushPromises()
      expect(state(w).openedRooms.map((r) => r.id)).toEqual(['c'])
    })

    it('replaces an opened room with its completed version', async () => {
      const w = await mountComp()
      const update = busHandler('chat_channel_updated', 0)
      update({ id: 'm', status: 'on_going', members: [1], owner: 9 })
      await flushPromises()
      update({ id: 'm', status: 'completed', members: [1] })
      expect(state(w).openedRooms[0]).toMatchObject({ id: 'm', status: 'completed' })
    })

    it('does nothing for a completed room that is not open', async () => {
      const w = await mountComp()
      busHandler('chat_channel_updated', 0)({ id: 'zz', status: 'completed' })
      expect(state(w).openedRooms).toEqual([])
    })
  })

  describe('message notifications', () => {
    it('opens the room minimised with an unread badge for a new message', async () => {
      const w = await mountComp()
      on('p-message_notification')({ owner: 9, members: [1], roomId: 'n1' })
      await flushPromises()
      expect(state(w).unreadCount).toEqual({ n1: 1 })
      expect(state(w).openedRooms[0]).toMatchObject({ id: 'n1', defaultVisible: false })
    })

    it('ignores already-open rooms, own messages and non-members', async () => {
      const w = await mountComp()
      const notify = on('p-message_notification')
      notify({ owner: 9, members: [1], roomId: 'n1' })
      await flushPromises()
      ctl.api.byId.mockClear()
      notify({ owner: 9, members: [1], roomId: 'n1' })
      notify({ owner: 1, members: [1], roomId: 'n2' })
      notify({ owner: 9, roomId: 'n3' })
      notify({ owner: 9, members: [1], roomId: 'n4', room: { owner: 1 } })
      expect(ctl.api.byId).not.toHaveBeenCalled()
      expect(state(w).openedRooms).toHaveLength(1)
    })

    it('chat box events reset unread, minimise and close the room', async () => {
      const w = await mountComp()
      on('p-message_notification')({ owner: 9, members: [1], roomId: 'n1' })
      await flushPromises()
      const box = w.findComponent({ name: 'ChatBox' })
      box.vm.$emit('on-reset-unread-count', 4)
      expect(state(w).unreadCount.n1).toBe(4)
      box.vm.$emit('on-reset-unread-count')
      expect(state(w).unreadCount.n1).toBe(0)
      await w.vm.$.setupState.handleRoomClick({ id: 'n1' })
      expect(state(w).openedRooms[0].defaultVisible).toBe(true)
      box.vm.$emit('on-minimize')
      expect(state(w).openedRooms[0].defaultVisible).toBe(false)
      box.vm.$emit('on-close')
      await flushPromises()
      expect(w.find('.chat-box').exists()).toBe(false)
    })
  })

  describe('addChatBoxUser and room limits', () => {
    it('opens the room between two technicians on click', async () => {
      const w = await mountComp()
      w.findComponent({ name: 'UsersList' }).vm.$emit('click', 7)
      await flushPromises()
      expect(ctl.api.between).toHaveBeenCalledWith(1, 7)
      expect(state(w).openedRooms[0].id).toBe('rb')
    })

    it.each([[0], [undefined], [1]])('ignores a click on user %s', async (id) => {
      await mountComp()
      const w = wrappers[0]
      w.findComponent({ name: 'UsersList' }).vm.$emit('click', id)
      await flushPromises()
      expect(ctl.api.between).not.toHaveBeenCalled()
    })

    it('does not open anything when no room exists or the lookup fails', async () => {
      const w = await mountComp()
      ctl.api.between.mockResolvedValueOnce(null)
      w.findComponent({ name: 'UsersList' }).vm.$emit('click', 7)
      await flushPromises()
      ctl.api.between.mockRejectedValueOnce(new Error('x'))
      w.findComponent({ name: 'UsersList' }).vm.$emit('click', 8)
      await flushPromises()
      expect(state(w).openedRooms).toEqual([])
    })

    it('keeps only the newest rooms up to maxChatBoxes', async () => {
      const w = await mountComp({ props: { maxChatBoxes: 2 } })
      ;['a', 'b', 'c'].forEach((id) => state(w).handleRoomClick({ id }))
      expect(state(w).openedRooms.map((r) => r.id)).toEqual(['b', 'c'])
    })
  })

  describe('chat transfer', () => {
    it('ignores requests for another technician or when chat is disabled', async () => {
      await mountComp()
      on('p-transfer_request')(transferReq({ technician: 5 }))
      expect(ctl.notif.open).not.toHaveBeenCalled()
      ctl.chatEnabled.value = false
      on('p-transfer_request')(transferReq())
      expect(ctl.notif.open).not.toHaveBeenCalled()
    })

    it('opens a persistent notification naming the sender and requester', async () => {
      await mountComp()
      on('p-transfer_request')(transferReq())
      const opts = ctl.notif.open.mock.calls[0][0]
      expect(opts).toMatchObject({ key: 'r1-1', duration: 0, message: 'chat_transfer_request' })
      const d = mount({ render: () => opts.description() })
      expect(d.text()).toContain('new_chat_transfer_request|Tech Two,Req')
      d.unmount()
    })

    it('approve accepts the transfer and suppresses the reject on close', async () => {
      await mountComp()
      const req = transferReq()
      on('p-transfer_request')(req)
      const opts = ctl.notif.open.mock.calls[0][0]
      const d = mount({ render: () => opts.description() })
      await d.find('.chat-notif-btn--success').trigger('click')
      expect(socket.emit).toHaveBeenCalledWith('p-transfter_accepted', req)
      expect(ctl.notif.destroy).toHaveBeenCalledWith('r1-1')
      socket.emit.mockClear()
      opts.onClose()
      expect(socket.emit).not.toHaveBeenCalled()
      d.unmount()
    })

    it('reject button and closing the notification both reject', async () => {
      await mountComp()
      const req = transferReq()
      on('p-transfer_request')(req)
      const opts = ctl.notif.open.mock.calls[0][0]
      const d = mount({ render: () => opts.description() })
      await d.find('.chat-notif-btn--danger').trigger('click')
      expect(socket.emit).toHaveBeenCalledWith('p-transfer_rejected', req)
      d.unmount()

      socket.emit.mockClear()
      on('p-transfer_request')(transferReq({ room: { id: 'r2', user: { name: 'X' } } }))
      ctl.notif.open.mock.calls[1][0].onClose()
      expect(socket.emit).toHaveBeenCalledWith('p-transfer_rejected', expect.objectContaining({}))
    })

    it('destroys the notification after the 60s timeout', async () => {
      vi.useFakeTimers()
      await mountComp()
      on('p-transfer_request')(transferReq())
      ctl.notif.destroy.mockClear()
      vi.advanceTimersByTime(60000)
      expect(ctl.notif.destroy).toHaveBeenCalledWith('r1-1')
    })

    it('the sender persists the transfer then announces completion without itself', async () => {
      await mountComp()
      const req = transferReq({
        from: 1,
        technician: 2,
        room: { id: 'r1', members: [1, 3], user: { name: 'Req' } },
      })
      await on('p-transfter_accepted')(req)
      expect(ctl.api.transfer).toHaveBeenCalledWith('r1', 2)
      expect(socket.emit).toHaveBeenCalledWith('p-transfer_completed', {
        ...req,
        room: { ...req.room, members: [3, 2] },
      })
    })

    it('ignores acceptance of transfers not sent by me', async () => {
      await mountComp()
      await on('p-transfter_accepted')(transferReq({ from: 5 }))
      expect(ctl.api.transfer).not.toHaveBeenCalled()
    })

    it('the new owner opens the room', async () => {
      const w = await mountComp()
      on('p-transfer_completed')(transferReq())
      expect(state(w).openedRooms.map((r) => r.id)).toEqual(['r1'])
    })

    it('the old owner leaves the room and closes its box', async () => {
      const w = await mountComp()
      state(w).handleRoomClick({ id: 'r1' })
      const req = transferReq({ from: 1, technician: 2 })
      on('p-transfer_completed')(req)
      expect(socket.emit).toHaveBeenCalledWith('p-leave_room', req.room)
      expect(state(w).openedRooms).toEqual([])
    })

    it('does nothing for an unrelated technician', async () => {
      const w = await mountComp()
      on('p-transfer_completed')(transferReq({ from: 8, technician: 9 }))
      expect(state(w).openedRooms).toEqual([])
      expect(socket.emit).not.toHaveBeenCalledWith('p-leave_room', expect.anything())
    })
  })

  describe('chatRoomCreatedHandler', () => {
    const created = () => busHandler('chat_channel_updated', 1)
    const pending = (id, extra = {}) => ({ id, status: 'pending', user: { name: 'U' }, ...extra })

    it('skips collaboration rooms and a disabled chat preference', async () => {
      await mountComp()
      created()(pending('c', { collaboration: true }))
      ctl.chatEnabled.value = false
      created()(pending('d'))
      expect(ctl.notif.open).not.toHaveBeenCalled()
    })

    it('clears the notification once the room is no longer pending', async () => {
      await mountComp()
      created()({ id: 'x', status: 'on_going', user: { name: 'U' } })
      expect(ctl.notif.destroy).toHaveBeenCalledWith('x')
      expect(ctl.notif.open).not.toHaveBeenCalled()
    })

    it('shows a claim notification with the context tags', async () => {
      await mountComp()
      created()(pending('p1', { contextList: ['Billing', 'VIP'] }))
      const opts = ctl.notif.open.mock.calls[0][0]
      expect(opts).toMatchObject({ key: 'p1', message: 'new_chat' })
      const d = mount({ render: () => opts.description() })
      expect(d.text()).toContain('new_chat_request|U')
      expect(d.findAll('li').map((l) => l.text())).toEqual(['Billing', 'VIP'])
      await d.find('.chat-notif-btn--success').trigger('click')
      expect(ctl.api.claim).toHaveBeenCalledWith('p1', 1)
      expect(ctl.notif.destroy).toHaveBeenCalledWith('p1')
      d.unmount()
    })

    it('omits the context list when there are no tags', async () => {
      await mountComp()
      created()(pending('p2'))
      const d = mount({ render: () => ctl.notif.open.mock.calls[0][0].description() })
      expect(d.find('ul').exists()).toBe(false)
      d.unmount()
    })

    it('caps visible notifications at 3 by closing the oldest', async () => {
      await mountComp()
      ;['a', 'b', 'c'].forEach((id) => created()(pending(id)))
      expect(ctl.notif.destroy).not.toHaveBeenCalled()
      created()(pending('d'))
      expect(ctl.notif.destroy).toHaveBeenCalledWith('a')
      expect(ctl.notif.open).toHaveBeenCalledTimes(4)
    })

    it('logout closes every open notification', async () => {
      await mountComp()
      created()(pending('a'))
      created()(pending('b'))
      busHandler('auth:logout')()
      expect(ctl.notif.destroy).toHaveBeenCalledWith('a')
      expect(ctl.notif.destroy).toHaveBeenCalledWith('b')
    })
  })
})
