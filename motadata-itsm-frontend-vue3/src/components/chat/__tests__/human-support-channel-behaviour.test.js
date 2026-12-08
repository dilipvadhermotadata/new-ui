import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const ctl = vi.hoisted(() => ({
  loggedIn: null,
  user: null,
  accessToken: null,
  techs: null,
  modules: null,
  multiTenant: null,
  socket: null,
  chatApi: {},
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.user}` : k) }),
}))

vi.mock('socket.io-client', () => ({
  default: vi.fn(() => ctl.socket),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: ctl.loggedIn,
    user: ctl.user,
    accessToken: ctl.accessToken,
  }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ctl.techs }),
  useTechnicianMethods: () => ({ initTechnicians: vi.fn() }),
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({ multiTenantEnvironment: ctl.multiTenant }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.modules }),
}))

vi.mock('../chat-api', () => ({
  getRequesterChatChannelApi: (...a) => ctl.chatApi.requester(...a),
  getGuestUserChatChannelApi: (...a) => ctl.chatApi.guest(...a),
  createRequesterChatChannelApi: (...a) => ctl.chatApi.create(...a),
  createMessageApi: (...a) => ctl.chatApi.createMessage(...a),
  transformRoom: (r) => ({ ...r, transformed: true }),
}))

vi.mock('../utils', () => ({
  chatUserName: (name) => (name ? `n:${name}` : ''),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', CHAT: 'chat' },
}))

vi.mock('../chat-box/chat-box.vue', () => ({
  default: {
    name: 'ChatBox',
    props: ['room', 'owner', 'createMessageFn', 'onlineUsers', 'eventPrefix'],
    emits: ['on-minimize', 'on-close'],
    template:
      '<div class="mock-chat-box"><slot name="connection-error" /><slot name="remark" /></div>',
  },
}))

vi.mock('../connection-error.vue', () => ({
  default: { name: 'ConnectionError', template: '<div class="mock-conn-error"></div>' },
}))

import io from 'socket.io-client'
import Bus from '@utils/emitter'
import HumanSupportChannel from '../human-support-channel.vue'

const wrappers = []
const errors = []

const mountComp = async (config = { enabled: true, welcomeMessage: 'welcome' }, props = {}) => {
  const w = mount(HumanSupportChannel, {
    props: { socketPath: '/chat', ...props },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      provide: { chatConfig: ref(config) },
      stubs: {
        portal: { template: '<div><slot /></div>' },
        FlotoAnchorLink: { template: '<a class="anchor" @click="$emit(\'click\')"><slot /></a>' },
        MBadge: { template: '<div class="badge"><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  await vi.advanceTimersByTimeAsync(1)
  await flushPromises()
  return w
}

const handlerFor = (event) => {
  const call = ctl.socket.on.mock.calls.find((c) => c[0] === event)
  return call && call[1]
}

describe('HumanSupportChannel behaviour', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    errors.length = 0
    vi.clearAllMocks()
    ctl.loggedIn = ref(true)
    ctl.user = ref({ id: 1, name: 'Req' })
    ctl.accessToken = ref('tok')
    ctl.techs = ref([{ id: 9, name: 'Tech' }])
    ctl.modules = ref(['request', 'chat'])
    ctl.multiTenant = ref(false)
    ctl.socket = { on: vi.fn(), off: vi.fn(), emit: vi.fn(), disconnect: vi.fn() }
    ctl.chatApi.requester = vi.fn().mockResolvedValue({ id: 'r1', status: 'pending', members: [1] })
    ctl.chatApi.guest = vi.fn().mockResolvedValue({ id: 'g1', status: 'pending' })
    ctl.chatApi.create = vi.fn().mockResolvedValue({ id: 'new' })
    ctl.chatApi.createMessage = vi.fn().mockResolvedValue({ ok: true })
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  it('connects a logged-in requester socket with token auth and fetches the channel', async () => {
    await mountComp()
    expect(io).toHaveBeenCalledTimes(1)
    const opts = io.mock.calls[0][1]
    expect(opts.query).toMatchObject({ id: 1, isRequester: true })
    expect(opts.query.isGuestUser).toBeUndefined()
    let token
    opts.auth((p) => (token = p))
    expect(token).toEqual({ token: 'tok' })
    expect(ctl.chatApi.requester).toHaveBeenCalled()
  })

  it('connects a guest with guest query and no auth', async () => {
    ctl.loggedIn = ref(false)
    await mountComp(
      { enabled: true, welcomeMessage: 'w' },
      { guestUserChannel: { owner: 'o1', user: { id: 7, name: 'Guest' } } }
    )
    const opts = io.mock.calls[0][1]
    expect(opts.query).toMatchObject({ id: 'o1', name: 'Guest', isGuestUser: true })
    expect(opts.auth).toBeUndefined()
    expect(ctl.chatApi.guest).toHaveBeenCalledWith('o1')
  })

  it('does not open a socket while the access token is missing, then retries when it arrives', async () => {
    ctl.accessToken = ref(null)
    await mountComp()
    expect(io).not.toHaveBeenCalled()
    ctl.accessToken.value = 'late'
    await flushPromises()
    expect(io).toHaveBeenCalledTimes(1)
  })

  it('does not build the container when chat is disabled', async () => {
    const w = await mountComp({ enabled: false })
    expect(io).not.toHaveBeenCalled()
    expect(w.find('.chat-trigger').exists()).toBe(false)
  })

  it('hides the trigger when the license lacks chat', async () => {
    ctl.modules = ref(['request'])
    const w = await mountComp()
    expect(w.find('.chat-trigger').exists()).toBe(false)
  })

  it('prefixes socket events with the host in a multi-tenant environment', async () => {
    ctl.multiTenant = ref(true)
    await mountComp()
    expect(handlerFor(`${window.location.host}-chat_closed`)).toBeTypeOf('function')
  })

  describe('roomUpdatedHandler', () => {
    const update = (payload) =>
      Bus.on.mock.calls.find((c) => c[0] === 'chat_channel_updated')[1](payload)

    it('re-fetches the channel when none is loaded yet', async () => {
      const w = await mountComp({ enabled: false })
      ctl.chatApi.requester.mockClear()
      ctl.chatApi.requester.mockResolvedValue({ id: 'r2', status: 'pending', members: [1] })
      update({ id: 'r2' })
      await flushPromises()
      expect(ctl.chatApi.requester).toHaveBeenCalledTimes(1)
      expect(w.exists()).toBe(true)
    })

    it('ignores updates for a different room', async () => {
      const w = await mountComp()
      update({ id: 'other', status: 'completed' })
      await flushPromises()
      expect(w.find('.chat-trigger').exists()).toBe(true)
      expect(Bus.on).toHaveBeenCalled()
    })

    it.each([
      ['completed', {}, 'chat_completed'],
      ['on_going', { technicianId: [9] }, 'you_are_chatting:n:Tech'],
      ['missed', {}, 'sorry-missed'],
    ])('shows the %s message in the remark', async (status, extra, expected) => {
      const w = await mountComp({
        enabled: true,
        welcomeMessage: 'w',
        missedMessage: 'sorry-missed',
      })
      w.vm.handleShowBox()
      await flushPromises()
      update({ id: 'r1', status, ...extra })
      await flushPromises()
      expect(w.find('.mock-chat-box').text()).toContain(expected)
    })

    it('offers to restart the conversation once the room is completed', async () => {
      const w = await mountComp()
      w.vm.handleShowBox()
      await flushPromises()
      update({ id: 'r1', status: 'completed' })
      await flushPromises()
      const link = w.find('a.cursor-pointer')
      expect(link.text()).toContain('click_here_to_start_new_conversation')
      await link.trigger('click')
      await vi.advanceTimersByTimeAsync(1)
      expect(w.find('.mock-chat-box').exists()).toBe(true)
    })
  })

  describe('handleMessageNotification', () => {
    const notify = (payload) => handlerFor('-message_notification')(payload)

    it('counts unread messages for this room while the box is closed', async () => {
      const w = await mountComp()
      notify({ owner: 5, members: [1], roomId: 'r1' })
      notify({ owner: 5, members: [1], roomId: 'r1' })
      await flushPromises()
      expect(w.find('.badge').exists()).toBe(true)
      expect(w.vm.$.setupState.unreadCount).toBe(2)
    })

    it('ignores messages for other rooms, own messages and non-members', async () => {
      const w = await mountComp()
      notify({ owner: 5, members: [1], roomId: 'other' })
      notify({ owner: 1, members: [1], roomId: 'r1' })
      notify({ owner: 5, members: [2] })
      expect(w.vm.$.setupState.unreadCount).toBe(0)
    })

    it('does not count while the box is open', async () => {
      const w = await mountComp()
      w.vm.handleShowBox()
      notify({ owner: 5, members: [1], roomId: 'r1' })
      expect(w.vm.$.setupState.unreadCount).toBe(0)
    })

    it('counts when the channel is not loaded yet', async () => {
      const w = await mountComp()
      w.vm.$.setupState.channel = undefined
      notify({ owner: 5, members: [1], roomId: 'any' })
      expect(w.vm.$.setupState.unreadCount).toBe(1)
    })

    it('uses the guest user as the current user when logged out', async () => {
      ctl.loggedIn = ref(false)
      const w = await mountComp(
        { enabled: true },
        { guestUserChannel: { owner: 'o1', user: { id: 7, name: 'G' } } }
      )
      notify({ owner: 5, members: [7], roomId: 'g1' })
      expect(w.vm.$.setupState.unreadCount).toBe(1)
    })
  })

  describe('getCurrentChannel', () => {
    it('guest on_going shows the technician name', async () => {
      ctl.loggedIn = ref(false)
      ctl.chatApi.guest = vi
        .fn()
        .mockResolvedValue({ id: 'g1', status: 'on_going', user: { name: 'Bob' } })
      const w = await mountComp(
        { enabled: true },
        { guestUserChannel: { owner: 'o1', user: { id: 7, name: 'G' } } }
      )
      expect(w.vm.$.setupState.message).toBe('you_are_chatting:n:Bob')
    })

    it('guest pending shows the welcome message', async () => {
      ctl.loggedIn = ref(false)
      const w = await mountComp(
        { enabled: true, welcomeMessage: 'hello' },
        { guestUserChannel: { owner: 'o1', user: { id: 7, name: 'G' } } }
      )
      expect(w.vm.$.setupState.message).toBe('hello')
    })

    it('logged-in on_going resolves the non-owner member to a technician', async () => {
      ctl.chatApi.requester = vi
        .fn()
        .mockResolvedValue({ id: 'r1', status: 'on_going', owner: 1, members: [1, 9] })
      const w = await mountComp()
      expect(w.vm.$.setupState.message).toBe('you_are_chatting:n:Tech')
    })

    it('transfer_completed refetches the channel', async () => {
      await mountComp()
      ctl.chatApi.requester.mockClear()
      handlerFor('-transfer_completed')()
      await flushPromises()
      expect(ctl.chatApi.requester).toHaveBeenCalledTimes(1)
    })
  })

  describe('chat_closed', () => {
    it('a guest is told the technician closed the chat and can restart', async () => {
      ctl.loggedIn = ref(false)
      const w = await mountComp(
        { enabled: true },
        { guestUserChannel: { owner: 'o1', user: { id: 7, name: 'G' } } }
      )
      w.vm.handleShowBox()
      handlerFor('-chat_closed')()
      await flushPromises()
      expect(w.vm.$.setupState.isChatClosedByTechnician).toBe(true)
      expect(w.find('a.anchor').text()).toContain('click_here_to_start_new_conversation')
    })

    it('a logged-in user is unaffected', async () => {
      const w = await mountComp()
      handlerFor('-chat_closed')()
      expect(w.vm.$.setupState.isChatClosedByTechnician).toBe(false)
    })
  })

  describe('restart conversation', () => {
    it('emits app:missed-chat when the AI bot is enabled', async () => {
      const w = await mountComp({ enabled: true, botSupport: true })
      w.vm.$.setupState.handleRestartConversation()
      expect(Bus.emit).toHaveBeenCalledWith('app:missed-chat')
    })
  })

  describe('socket lifecycle', () => {
    it('tracks connection state and joins on connect', async () => {
      const w = await mountComp()
      handlerFor('disconnect')()
      expect(w.vm.$.setupState.connected).toBe(false)
      handlerFor('connect')()
      expect(ctl.socket.emit).toHaveBeenCalledWith('-join', { id: 1, name: 'Req' })
      expect(w.vm.$.setupState.connected).toBe(true)
    })

    it('shows the connection error inside the open chat box when disconnected', async () => {
      const w = await mountComp()
      w.vm.handleShowBox()
      handlerFor('connect_error')()
      await flushPromises()
      expect(w.find('.mock-conn-error').exists()).toBe(true)
    })

    it('creates the channel then the first message', async () => {
      const w = await mountComp()
      await w.vm.$.setupState.createMessageFn('hi', [])
      expect(ctl.chatApi.create).toHaveBeenCalledWith(1)
      expect(ctl.chatApi.createMessage).toHaveBeenCalledWith('new', 'hi', [])
    })

    it('disconnects the socket and unsubscribes on unmount', async () => {
      const w = await mountComp()
      w.unmount()
      wrappers.length = 0
      expect(ctl.socket.disconnect).toHaveBeenCalled()
      expect(Bus.off).toHaveBeenCalledWith('chat_channel_updated', expect.any(Function))
    })

    it('auto-opens the box for a transferred guest channel', async () => {
      ctl.loggedIn = ref(false)
      const w = await mountComp(
        { enabled: true },
        { guestUserChannel: { owner: 'o', status: 'on_going', user: { id: 7, name: 'G' } } }
      )
      await vi.advanceTimersByTimeAsync(1000)
      expect(w.find('.mock-chat-box').exists()).toBe(true)
    })
  })
})
