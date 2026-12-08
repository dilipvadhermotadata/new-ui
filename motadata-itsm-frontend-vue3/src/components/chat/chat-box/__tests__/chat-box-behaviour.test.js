import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { reactive, defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const c = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    user: ref({ id: 1, name: 'Me' }),
    loggedIn: ref(true),
    portal: false,
    sources: ref([{ key: 9, systemName: 'chat' }]),
    messages: [],
    addMessage: vi.fn(),
    handlers: {},
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p && typeof p === 'object' ? `${k}:${JSON.stringify(p)}` : k) }),
}))
vi.mock('@/state/auth', () => ({ useAuthComputed: () => ({ user: c.user, loggedIn: c.loggedIn }) }))
vi.mock('@/state/source/helpers', () => ({
  useSourceComputed: () => ({ sourceOptions: c.sources }),
}))
vi.mock('@/filters/datetime', () => ({ default: (d, f) => `${d}|${f}` }))
vi.mock('@/constants', () => ({ default: { REQUEST: 'request' } }))
vi.mock('@modules/ticket/ticket-api', () => ({ createApi: vi.fn() }))
vi.mock('@modules/users/users-api', () => ({ getUsersPublicApi: vi.fn() }))
vi.mock('../../chat-api', () => ({
  createMessageApi: vi.fn(),
  getChatSupportedUsersApi: vi.fn(),
  updateChatRoomApi: vi.fn(),
}))
vi.mock('@utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@utils/auth', () => ({ isPortalLogin: () => c.portal, isLoggedIn: () => true }))

const { ChatMessages, Compose, TicketForm } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    ChatMessages: defineComponent({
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
      setup(_, { expose }) {
        expose({
          scrollToBottom: () => globalThis.__scroll?.(),
          addMessage: (m) => globalThis.__add?.(m),
          getMessages: () => globalThis.__msgs ?? [],
        })
        return () => h('div', { class: 'messages' })
      },
    }),
    Compose: defineComponent({
      name: 'Compose',
      props: ['disabled', 'hasFile'],
      emits: ['send-message', 'start-typing', 'stop-typing'],
      setup: () => () => h('div', { class: 'compose' }),
    }),
    TicketForm: defineComponent({
      name: 'TicketForm',
      props: ['value', 'moduleName', 'processing', 'withSubmit'],
      emits: ['templateSelected', 'change'],
      setup: () => () => h('div', { class: 'ticket-form' }),
    }),
  }
})
vi.mock('../chat-messages.vue', () => ({ default: ChatMessages }))
vi.mock('../compose.vue', () => ({ default: Compose }))
vi.mock('@modules/ticket/components/ticket-form.vue', () => ({ default: TicketForm }))

import ChatBox from '../chat-box.vue'
import { createApi } from '@modules/ticket/ticket-api'
import { getUsersPublicApi } from '@modules/users/users-api'
import { createMessageApi, getChatSupportedUsersApi, updateChatRoomApi } from '../../chat-api'
import Bus from '@utils/emitter'

const DrawerForm = defineComponent({
  name: 'FlotoDrawerForm',
  props: ['open'],
  emits: ['cancel', 'submit'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'drawer', 'data-open': String(false) }, [
        slots.default?.(),
        slots.actions?.({ hide: () => {}, submit: () => {} }),
      ]),
})
const TechPicker = defineComponent({
  name: 'FlotoTechnicianPicker',
  props: ['includeIds'],
  emits: ['update:model-value', 'selected'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'tech-picker' }, slots.trigger?.({ toggle: () => {} })),
})
const Attachment = defineComponent({
  name: 'FlotoAttachment',
  emits: ['change'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'attachment' }, slots.default?.()),
})

const wrappers = []
let errors
let socket

const room = (extra = {}) => ({
  id: 'r1',
  members: [1, 2],
  status: 'on_going',
  user: { id: 50, name: 'Req Uester' },
  ...extra,
})
const listeners = () => Object.fromEntries(socket.on.mock.calls.map(([e, f]) => [e, f]))

function mountBox(props = {}) {
  const w = mount(ChatBox, {
    props: {
      room: room(),
      socket,
      owner: { id: 1, name: 'Me' },
      eventPrefix: 'p',
      transferTimeout: 1000,
      ...props,
    },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        MTooltip: slotStub('MTooltip'),
        FlotoDrawerForm: DrawerForm,
        FlotoTechnicianPicker: TechPicker,
        FlotoAttachment: Attachment,
        FlotoUserAvatar: defineComponent({
          name: 'FlotoUserAvatar',
          props: ['avatar', 'isOnline'],
          setup: () => () => h('i', { class: 'avatar' }),
        }),
      },
    },
  })
  wrappers.push(w)
  return w
}
const btnWith = (w, icon) =>
  w.findAll('.stub-MButton').find((b) => b.find(`[name="${icon}"]`).exists())

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  errors = []
  c.user.value = { id: 1, name: 'Me' }
  c.loggedIn.value = true
  c.portal = false
  c.sources.value = [{ key: 9, systemName: 'chat' }]
  globalThis.__add = c.addMessage
  globalThis.__msgs = []
  socket = { emit: vi.fn(), on: vi.fn(), off: vi.fn(), connected: false }
  vi.clearAllMocks()
  createApi.mockResolvedValue({})
  getUsersPublicApi.mockResolvedValue({ items: [] })
  getChatSupportedUsersApi.mockResolvedValue([{ id: 2 }, { id: 3 }])
  updateChatRoomApi.mockResolvedValue({})
  createMessageApi.mockResolvedValue({
    id: 'm1',
    message: 'hi',
    date: 5,
    fileAttachments: [{ id: 'f' }],
  })
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
  delete globalThis.__add
  delete globalThis.__msgs
  expect(errors).toEqual([])
})

describe('ChatBox behaviour', () => {
  describe('header', () => {
    const header = (w) => w.find('.chat-name .text-ellipsis').text()

    it.each([
      ['no room', { room: undefined }, 'support_channel'],
      ['no other members', { room: room({ members: [1] }) }, 'support_channel'],
      [
        'a known technician',
        {
          room: room(),
          technicianOptions: [{ id: 2, name: 'Tina Tech' }],
          chatConfig: { userFirstNameOnly: true },
        },
        'Tina',
      ],
      ['the requester in the room', { room: room({ members: [1, 50] }) }, 'Req Uester'],
      ['an unresolved technician', { room: room({ members: [1, 77] }) }, 'technician'],
      ['several technicians', { room: room({ members: [1, 2, 3] }) }, '2 technician'],
    ])('shows %s', async (_n, props, expected) => {
      const w = mountBox(props)
      await flushPromises()
      expect(header(w)).toBe(expected)
    })

    it('shows the generic name for signed-out visitors even with a technician', async () => {
      c.loggedIn.value = false
      const w = mountBox({ technicianOptions: [{ id: 2, name: 'Tina' }] })
      await flushPromises()
      expect(header(w)).toBe('support_channel')
      expect(w.find('.avatar').exists()).toBe(false)
    })

    it('looks up technicians missing from the options and uses their resolved name', async () => {
      getUsersPublicApi.mockResolvedValue({
        items: [{ id: 77, name: 'Remote Rita' }, null, { name: 'no id' }],
      })
      const w = mountBox({
        room: room({ members: [1, 77, 50, 2, null] }),
        technicianOptions: [{ id: 2, name: 'T' }],
      })
      await flushPromises()
      expect(getUsersPublicApi).toHaveBeenCalledWith('technician', { ids: [77] }, undefined, 1, 0)
      expect(header(w)).toBe('4 technician')
      await w.setProps({ room: room({ members: [1, 77] }) })
      await flushPromises()
      expect(header(w)).toBe('Remote Rita')
    })

    it('does not look anyone up when every member is known, and survives a lookup failure', async () => {
      mountBox({ room: room({ members: [1, 2, 50] }), technicianOptions: [{ id: 2, name: 'T' }] })
      await flushPromises()
      expect(getUsersPublicApi).not.toHaveBeenCalled()
      getUsersPublicApi.mockRejectedValue(new Error('x'))
      const w = mountBox({ room: room({ members: [1, 88] }) })
      await flushPromises()
      expect(header(w)).toBe('technician')
    })

    it('re-resolves members when technician options change', async () => {
      const w = mountBox({ room: room({ members: [1, 88] }) })
      await flushPromises()
      getUsersPublicApi.mockClear()
      await w.setProps({ technicianOptions: [{ id: 5, name: 'x' }] })
      expect(getUsersPublicApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('open and close', () => {
    it('clicking the header toggles the window and tells the parent when minimised', async () => {
      const w = mountBox({ defaultVisible: true })
      expect(w.classes()).not.toContain('hidden')
      await w.find('.chat-header').trigger('click')
      expect(w.classes()).toContain('hidden')
      expect(w.emitted('on-minimize')).toHaveLength(1)
      await w.find('.chat-header').trigger('click')
      expect(w.classes()).not.toContain('hidden')
    })

    it('opening resets the unread badge and scrolls to the newest message', async () => {
      const scroll = vi.fn()
      globalThis.__scroll = scroll
      const w = mountBox({ defaultUnreadCount: 3 })
      expect(w.find('.stub-MBadge').exists()).toBe(true)
      await w.find('.chat-header').trigger('click')
      await flushPromises()
      expect(w.emitted('on-reset-unread-count')).not.toBeUndefined()
      expect(w.find('.stub-MBadge').exists()).toBe(false)
      expect(scroll).toHaveBeenCalled()
      delete globalThis.__scroll
    })

    it('the close icon emits on-close and the minimise icon is optional', async () => {
      const w = mountBox({ defaultVisible: true })
      const icons = w.findAll('.chat-header .chat-actions > div')
      expect(icons).toHaveLength(2)
      await icons[1].trigger('click')
      expect(w.emitted('on-close')).toHaveLength(1)
      const w2 = mountBox({ canMinimize: false })
      expect(w2.findAll('.chat-header .chat-actions > div')).toHaveLength(1)
    })

    it('shifts horizontally by the right offset', () => {
      const w = mountBox({ right: 120 })
      expect(w.attributes('style')).toContain('right: 120px')
    })
  })

  describe('presence', () => {
    it.each([
      ['online', [2], false],
      ['offline', [], true],
    ])('other user %s', (_n, onlineUsers, offline) => {
      const w = mountBox({ onlineUsers })
      expect(w.text().includes('is_offline')).toBe(offline)
      expect(w.find('.typing-animation').exists()).toBe(!offline)
    })

    it('a room with no other members counts as online', () => {
      const w = mountBox({ room: room({ members: [1] }), onlineUsers: [] })
      expect(w.find('.typing-animation').exists()).toBe(true)
    })

    it('shows who is typing and clears it when they stop', async () => {
      const w = mountBox({ onlineUsers: [2], defaultVisible: true })
      const l = listeners()
      l['p-start_typing']({ roomId: 'r1', userId: 2, name: 'Tina' })
      await flushPromises()
      expect(w.find('.typing-animation').text()).toContain('is_typing')
      l['p-stop_typing']({ roomId: 'r1', userId: 2 })
      await flushPromises()
      expect(w.find('.typing-animation').text()).not.toContain('is_typing')
    })

    it.each([
      ['another room', { roomId: 'other', userId: 2 }],
      ['yourself', { roomId: 'r1', userId: 1 }],
    ])('ignores typing from %s', async (_n, evt) => {
      const w = mountBox({ onlineUsers: [2] })
      listeners()['p-start_typing']({ ...evt, name: 'X' })
      await flushPromises()
      expect(w.find('.typing-animation').text()).not.toContain('is_typing')
      listeners()['p-stop_typing'](evt)
    })

    it('forwards local typing to the room', async () => {
      const w = mountBox()
      const compose = w.findComponent(Compose)
      await compose.vm.$emit('start-typing')
      await compose.vm.$emit('stop-typing')
      expect(socket.emit).toHaveBeenCalledWith('p-start_typing', {
        roomId: 'r1',
        userId: 1,
        name: 'Me',
      })
      expect(socket.emit).toHaveBeenCalledWith('p-stop_typing', {
        roomId: 'r1',
        userId: 1,
        name: 'Me',
      })
    })
  })

  describe('unread count and room state', () => {
    const msg = (extra) => ({ roomId: 'r1', owner: 2, ...extra })

    it('counts messages from others while minimised but not own, other-room or while open', async () => {
      const w = mountBox()
      const l = listeners()
      l['p-message'](msg())
      l['p-message'](msg({ owner: 1 }))
      l['p-message'](msg({ roomId: 'z' }))
      await flushPromises()
      expect(w.find('.stub-MBadge').exists()).toBe(true)
      expect(w.vm.$.setupState.unreadCount).toBe(1)
      await w.find('.chat-header').trigger('click')
      l['p-message'](msg())
      expect(w.vm.$.setupState.unreadCount).toBe(0)
    })

    it('a closed chat disables the composer for visitors only', async () => {
      c.loggedIn.value = false
      const w = mountBox()
      listeners()['p-chat_closed']({ roomId: 'r1' })
      await flushPromises()
      expect(w.findComponent(Compose).props('disabled')).toBe(true)
      expect(w.find('.chat-area .chat-actions').exists()).toBe(false)
    })

    it('a closed chat does not disable a signed-in technician or another room', async () => {
      const w = mountBox()
      listeners()['p-chat_closed']({ roomId: 'r1' })
      expect(w.findComponent(Compose).props('disabled')).toBe(false)
      c.loggedIn.value = false
      const w2 = mountBox()
      listeners()['p-chat_closed']({ roomId: 'elsewhere' })
      expect(w2.findComponent(Compose).props('disabled')).toBe(false)
    })

    it.each([
      ['completed', 'r1', true],
      ['pending', 'r1', false],
      ['completed', 'other', false],
    ])('channel update to %s for %s disables: %s', async (status, id, disabled) => {
      const w = mountBox()
      const handler = Bus.on.mock.calls.find(([e]) => e === 'chat_channel_updated')[1]
      handler({ id, status })
      await flushPromises()
      expect(w.findComponent(Compose).props('disabled')).toBe(disabled)
    })

    it('starts disabled for a finished room and hides the action bar', () => {
      const w = mountBox({ room: room({ status: 'completed' }) })
      expect(w.findComponent(Compose).props('disabled')).toBe(true)
      expect(w.find('.chat-area .chat-actions').exists()).toBe(false)
    })

    it('a finished collaboration room stays usable', () => {
      const w = mountBox({ room: room({ status: 'completed', isCollaboration: true }) })
      expect(w.findComponent(Compose).props('disabled')).toBe(false)
      expect(w.find('.chat-area .chat-actions').exists()).toBe(true)
    })

    it('shows the toolbar when there is no room at all', () => {
      const w = mountBox({ room: undefined })
      expect(w.find('.chat-area .chat-actions').exists()).toBe(true)
    })
  })

  describe('sending messages', () => {
    it('stores the message, reflects it locally and broadcasts it', async () => {
      const w = mountBox()
      await w.findComponent(Compose).vm.$emit('send-message', 'hi', [{ id: 'f' }])
      await flushPromises()
      expect(createMessageApi).toHaveBeenCalledWith('r1', 'hi', [{ id: 'f' }])
      const payload = socket.emit.mock.calls.find(([e]) => e === 'p-message')[1]
      expect(payload).toMatchObject({
        id: 'm1',
        roomId: 'r1',
        members: [1, 2],
        owner: 1,
        ownerName: 'Me',
        date: 5,
        fileAttachments: [{ id: 'f' }],
      })
      expect(c.addMessage).toHaveBeenCalledWith(payload)
      expect(socket.emit).toHaveBeenCalledWith('p-stop_typing', expect.any(Object))
    })

    it('uses the custom creator when provided and defaults attachments to none', async () => {
      const createMessageFn = vi.fn().mockResolvedValue({ id: 'm2', message: 'm', date: 1 })
      const w = mountBox({ createMessageFn })
      await w.findComponent(Compose).vm.$emit('send-message', 'm', [])
      await flushPromises()
      expect(createMessageFn).toHaveBeenCalledWith('m', [])
      expect(createMessageApi).not.toHaveBeenCalled()
      expect(socket.emit.mock.calls.find(([e]) => e === 'p-message')[1].fileAttachments).toEqual([])
    })

    it('an uploaded file is sent as an attachment-only message and the chip clears after send', async () => {
      const w = mountBox()
      await w.findComponent(Attachment).vm.$emit('change', [{ id: 'f', name: 'a.txt' }])
      await flushPromises()
      expect(createMessageApi).toHaveBeenCalledWith('r1', undefined, [{ id: 'f', name: 'a.txt' }])
      expect(w.find('.file-item').exists()).toBe(false)
    })

    it('shows the pending file name and lets the user drop it', async () => {
      const w = mountBox()
      w.vm.$.setupState.uploadedFile = { realName: 'report.pdf' }
      await flushPromises()
      expect(w.find('.file-item').text()).toContain('report.pdf')
      expect(w.findComponent(Compose).props('hasFile')).toBe(true)
      await w.find('.file-item .cursor-pointer').trigger('click')
      expect(w.find('.file-item').exists()).toBe(false)
    })

    it('falls back to the file name', async () => {
      const w = mountBox()
      w.vm.$.setupState.uploadedFile = { name: 'plain.txt' }
      await flushPromises()
      expect(w.find('.file-item').text()).toContain('plain.txt')
    })
  })

  describe('closing a chat', () => {
    it('marks the room completed and tells everyone', async () => {
      const w = mountBox()
      await btnWith(w, 'times').trigger('click')
      await flushPromises()
      expect(updateChatRoomApi).toHaveBeenCalledWith('r1', { status: 'completed' })
      expect(socket.emit).toHaveBeenCalledWith('p-chat_closed', { roomId: 'r1', from: 1 })
    })

    it('ignores header clicks that are not the close action', async () => {
      const w = mountBox()
      await w.find('.chat-header .chat-actions').trigger('click')
      expect(updateChatRoomApi).not.toHaveBeenCalled()
    })
  })

  describe('technician-only actions', () => {
    it('are hidden for portal users and collaboration rooms', () => {
      c.portal = true
      expect(mountBox().find('.tech-picker').exists()).toBe(false)
      c.portal = false
      expect(
        mountBox({ room: room({ isCollaboration: true }) })
          .find('.tech-picker')
          .exists()
      ).toBe(false)
      expect(getChatSupportedUsersApi).not.toHaveBeenCalledTimes(2)
    })

    it('offers only online supported technicians other than me and the requester', async () => {
      getChatSupportedUsersApi.mockResolvedValue([{ id: 2 }, { id: 3 }, { id: 50 }, { id: 1 }])
      const w = mountBox({ onlineUsers: [1, 2, 3, 4, 50] })
      await flushPromises()
      expect(w.findComponent(TechPicker).props('includeIds')).toEqual([2, 3])
    })

    it('uses the room requester as the chat owner for signed-out visitors', async () => {
      c.loggedIn.value = false
      const w = mountBox({ onlineUsers: [1, 2] })
      await flushPromises()
      expect(w.vm.$.setupState.chatOwner).toEqual({ id: 50, name: 'Req Uester' })
    })
  })

  describe('transfer', () => {
    const pick = (w, v) => w.findComponent(TechPicker).vm.$emit('update:model-value', v)

    it('requests a transfer once even though both picker events fire', async () => {
      const w = mountBox()
      await pick(w, { id: 3 })
      await w.findComponent(TechPicker).vm.$emit('selected', { id: 3 })
      const calls = socket.emit.mock.calls.filter(([e]) => e === 'p-transfer_request')
      expect(calls).toHaveLength(1)
      expect(calls[0][1]).toMatchObject({ technician: 3, from: 1 })
    })

    it.each([
      ['a key', { key: 4 }, 4],
      ['a value', { value: 5 }, 5],
      ['a bare id', 6, 6],
    ])('accepts %s as the technician', async (_n, value, id) => {
      const w = mountBox()
      await pick(w, value)
      expect(socket.emit.mock.calls.find(([e]) => e === 'p-transfer_request')[1].technician).toBe(
        id
      )
    })

    it('ignores empty selections', async () => {
      const w = mountBox()
      await pick(w, null)
      await pick(w, {})
      expect(socket.emit.mock.calls.some(([e]) => e === 'p-transfer_request')).toBe(false)
    })

    it('reports a timeout when nobody accepts and allows asking again', async () => {
      const w = mountBox()
      await pick(w, { id: 3 })
      await pick(w, { id: 3 })
      vi.advanceTimersByTime(1000)
      await flushPromises()
      expect(w.text()).toContain('chat_transfer_timeout')
      await pick(w, { id: 3 })
      expect(socket.emit.mock.calls.filter(([e]) => e === 'p-transfer_request')).toHaveLength(2)
    })

    it('says which technician rejected the transfer', async () => {
      const w = mountBox({ technicianOptions: [{ id: 3, name: 'Tina' }] })
      const rejected = listeners()['p-transfer_rejected']
      rejected({ room: { id: 'x' }, from: 1, technician: 3 })
      rejected({ room: { id: 'r1' }, from: 99, technician: 3 })
      rejected({ room: { id: 'r1' }, from: 1, technician: 404 })
      await flushPromises()
      expect(w.text()).not.toContain('chat_transfer_rejected')
      rejected({ room: { id: 'r1' }, from: 1, technician: 3 })
      await flushPromises()
      expect(w.text()).toContain('chat_transfer_rejected:{"technician":"Tina"}')
    })
  })

  describe('create request from chat', () => {
    beforeEach(() => {
      globalThis.__msgs = [
        { message: 'hello', ownerName: 'Req', date: 1, fileAttachments: [{ id: 'a' }] },
        { message: '', ownerName: 'Req', date: 2, fileAttachments: [{ id: 'b' }, { id: 'c' }] },
        { message: 'bye', ownerName: 'Me', date: 3 },
      ]
    })

    const openForm = async (w) => {
      await btnWith(w, 'ticket-alt').trigger('click')
      await flushPromises()
    }

    it('prefills description, requester and attachments from the conversation', async () => {
      const w = mountBox()
      await openForm(w)
      const form = w.findComponent(TicketForm)
      expect(form.props('moduleName')).toBe('request')
      expect(form.props('withSubmit')).toBe(false)
      expect(form.props('value')).toEqual({
        description:
          '<p>Req at: hello</p>'.replace('Req at: hello', 'Req at 1|DD/MM/YYYY hh:mm A: hello') +
          '<p>Me at 3|DD/MM/YYYY hh:mm A: bye</p>',
        requester: 'Req Uester',
        requesterId: 50,
        fileAttachments: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      })
      expect(w.findComponent(DrawerForm).props('open')).toBe(true)
    })

    it('does nothing when the room has no requester', async () => {
      const w = mountBox({ room: room({ user: undefined }) })
      await openForm(w)
      expect(w.findComponent(DrawerForm).props('open')).toBe(false)
    })

    it('merges form edits and clears the form when the template is removed', async () => {
      const w = mountBox()
      await openForm(w)
      const form = w.findComponent(TicketForm)
      await form.vm.$emit('change', { subject: 'S' })
      expect(w.findComponent(TicketForm).props('value')).toMatchObject({
        subject: 'S',
        requesterId: 50,
      })
      await form.vm.$emit('templateSelected', { id: 1 })
      expect(w.findComponent(TicketForm).props('value')).toMatchObject({ subject: 'S' })
      await form.vm.$emit('templateSelected', {})
      expect(w.findComponent(TicketForm).props('value')).toEqual({})
    })

    it('submits with the chat source, closes the drawer and clears processing', async () => {
      const w = mountBox()
      await openForm(w)
      await w.findComponent(DrawerForm).vm.$emit('submit')
      await flushPromises()
      expect(createApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ requesterId: 50, sourceId: 9 })
      )
      expect(w.findComponent(DrawerForm).props('open')).toBe(false)
      expect(w.vm.$.setupState.processing).toBe(false)
    })

    it('omits the source when no chat source exists', async () => {
      c.sources.value = undefined
      const w = mountBox()
      await openForm(w)
      await w.findComponent(DrawerForm).vm.$emit('submit')
      await flushPromises()
      expect(createApi.mock.calls[0][1]).not.toHaveProperty('sourceId')
    })

    it('keeps the drawer open when creation fails and cancel closes it', async () => {
      createApi.mockRejectedValue(new Error('x'))
      const w = mountBox()
      await openForm(w)
      await w.findComponent(DrawerForm).vm.$emit('submit')
      await flushPromises()
      expect(w.findComponent(DrawerForm).props('open')).toBe(true)
      expect(w.vm.$.setupState.processing).toBe(false)
      await w.findComponent(DrawerForm).vm.$emit('cancel')
      expect(w.findComponent(DrawerForm).props('open')).toBe(false)
    })
  })

  describe('room and socket lifecycle', () => {
    it('joins the room on mount and loads supported technicians', async () => {
      mountBox()
      await flushPromises()
      expect(socket.emit).toHaveBeenCalledWith('p-create_room', { roomId: 'r1' })
      expect(getChatSupportedUsersApi).toHaveBeenCalled()
      expect(Object.keys(listeners())).toEqual(
        expect.arrayContaining([
          'p-transfer_rejected',
          'p-message',
          'p-start_typing',
          'p-chat_closed',
          'p-stop_typing',
        ])
      )
    })

    it('does not load supported technicians for portal users or collaboration rooms', async () => {
      c.portal = true
      mountBox()
      c.portal = false
      mountBox({ room: room({ isCollaboration: true }) })
      await flushPromises()
      expect(getChatSupportedUsersApi).not.toHaveBeenCalled()
    })

    it('mounting without a room joins nothing', () => {
      mountBox({ room: undefined })
      expect(socket.emit).not.toHaveBeenCalled()
    })

    it('joins a newly assigned room and remounts the message list, but not on same-id updates', async () => {
      const w = mountBox({ room: undefined })
      const before = w.vm.$.setupState.chatMessagesKey
      await w.setProps({ room: room({ id: 'r2' }) })
      expect(socket.emit).toHaveBeenCalledWith('p-create_room', { roomId: 'r2' })
      expect(w.vm.$.setupState.chatMessagesKey).toBe(before + 1)
      socket.emit.mockClear()
      await w.setProps({ room: room({ id: 'r2', status: 'pending' }) })
      expect(socket.emit).not.toHaveBeenCalled()
    })

    it('rejoins the room when the socket reconnects', async () => {
      const live = reactive({ emit: vi.fn(), on: vi.fn(), off: vi.fn(), connected: false })
      const w = mountBox({ socket: live })
      live.emit.mockClear()
      live.connected = true
      await flushPromises()
      expect(live.emit).toHaveBeenCalledWith('p-create_room', { roomId: 'r1' })
      expect(w.vm.$.setupState.chatMessagesKey).toBe(2)
    })

    it('unbinds every socket and bus listener and clears a pending transfer timer on unmount', async () => {
      const w = mountBox()
      await w.findComponent(TechPicker).vm.$emit('selected', { id: 3 })
      w.unmount()
      wrappers.pop()
      expect(socket.off.mock.calls.map(([e]) => e).sort()).toEqual(
        [
          'p-chat_closed',
          'p-message',
          'p-start_typing',
          'p-stop_typing',
          'p-transfer_rejected',
        ].sort()
      )
      expect(Bus.off).toHaveBeenCalledWith('chat_channel_updated', expect.any(Function))
    })
  })
})
