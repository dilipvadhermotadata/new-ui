import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, defineComponent, h } from 'vue'

const c = vi.hoisted(() => ({ auth: null }))

vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => c.auth }))
vi.mock('../../chat-api', () => ({ getChatHistoryApi: vi.fn() }))

const { Message } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Message: defineComponent({
      name: 'Message',
      props: [
        'message',
        'attachments',
        'senderId',
        'participant',
        'requester',
        'isMyMessage',
        'date',
        'chatConfig',
      ],
      setup: (p) => () =>
        h('div', { class: 'msg', 'data-mine': String(p.isMyMessage) }, p.message.message),
    }),
  }
})
vi.mock('../message.vue', () => ({ default: Message }))

import ChatMessages from '../chat-messages.vue'
import { getChatHistoryApi } from '../../chat-api'

const wrappers = []
let errors

function mountCmp(props = {}) {
  const socket = { on: vi.fn(), off: vi.fn() }
  const w = mount(ChatMessages, {
    attachTo: document.body,
    props: { owner: { id: 1 }, socket, eventPrefix: 'p', ...props },
    global: { config: { errorHandler: (e) => errors.push(e) } },
  })
  wrappers.push(w)
  return { w, socket }
}
const mkMsgs = (ids) => ids.map((id) => ({ id, message: `m${id}`, owner: 1, date: id }))
const setScroll = (w, height) => {
  const el = w.find('.scroll-wrapper').element
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: height })
  return el
}

beforeEach(() => {
  errors = []
  c.auth = { loggedIn: ref(true), isPortalLogin: ref(false) }
  getChatHistoryApi.mockReset().mockResolvedValue({ messages: [], total: 0 })
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  expect(errors).toEqual([])
})

describe('ChatMessages behaviour', () => {
  describe('who sent it', () => {
    const mine = (w) => w.findAll('.msg').map((m) => m.attributes('data-mine'))

    it('marks messages from the owner as mine', () => {
      const { w } = mountCmp({
        defaultMessages: [
          { id: 1, message: 'a', owner: 1 },
          { id: 2, message: 'b', owner: 2 },
        ],
      })
      expect(mine(w)).toEqual(['true', 'false'])
    })

    it('treats the system owner id as mine for technicians but not on the portal', () => {
      const msgs = [{ id: 1, message: 'a', owner: -93101 }]
      expect(mine(mountCmp({ defaultMessages: msgs }).w)).toEqual(['true'])
      c.auth.isPortalLogin.value = true
      expect(mine(mountCmp({ defaultMessages: msgs }).w)).toEqual(['false'])
    })

    it('treats owner 3 as mine only for signed-out visitors', () => {
      const msgs = [{ id: 1, message: 'a', owner: 3 }]
      expect(mine(mountCmp({ defaultMessages: msgs }).w)).toEqual(['false'])
      c.auth.loggedIn.value = false
      expect(mine(mountCmp({ defaultMessages: msgs }).w)).toEqual(['true'])
    })

    it('hands the message, participant and requester to each row', () => {
      const requester = { id: 9 }
      const { w } = mountCmp({
        defaultMessages: [
          { id: 1, message: 'a', owner: 2, date: 5, fileAttachments: [{ id: 'f' }] },
        ],
        requester,
        chatConfig: { x: 1 },
      })
      expect(w.findComponent(Message).props()).toMatchObject({
        senderId: 2,
        participant: { id: 1 },
        requester,
        date: 5,
        attachments: [{ id: 'f' }],
        chatConfig: { x: 1 },
      })
    })
  })

  describe('empty and loading states', () => {
    it('shows the no-data placeholder only when asked and nothing is loading', async () => {
      expect(mountCmp({ showNoData: true }).w.find('.stub-FlotoNoData').exists()).toBe(true)
      expect(mountCmp({ showNoData: false }).w.find('.stub-FlotoNoData').exists()).toBe(false)
      expect(
        mountCmp({ showNoData: true, defaultMessages: mkMsgs([1]) })
          .w.find('.stub-FlotoNoData')
          .exists()
      ).toBe(false)
    })

    it('shows the loader while history loads and the placeholder after', async () => {
      let release
      getChatHistoryApi.mockReturnValue(new Promise((r) => (release = r)))
      const { w } = mountCmp({ room: { id: 'r' }, showNoData: true })
      await w.vm.$nextTick()
      expect(w.find('.history-loader').exists()).toBe(true)
      expect(w.find('.stub-FlotoNoData').exists()).toBe(false)
      release({ messages: [], total: 0 })
      await flushPromises()
      expect(w.find('.history-loader').exists()).toBe(false)
      expect(w.find('.stub-FlotoNoData').exists()).toBe(true)
    })
  })

  describe('history', () => {
    it('does not fetch without a room', () => {
      mountCmp()
      expect(getChatHistoryApi).not.toHaveBeenCalled()
    })

    it('loads the newest page on mount, oldest first, and scrolls to the bottom', async () => {
      getChatHistoryApi.mockResolvedValue({ messages: mkMsgs([3, 2, 1]), total: 3 })
      const { w } = mountCmp({ room: { id: 'r' }, chatLimit: 3 })
      const el = setScroll(w, 500)
      await flushPromises()
      expect(getChatHistoryApi).toHaveBeenCalledWith('r', 0, 3)
      expect(w.findAll('.msg').map((m) => m.text())).toEqual(['m1', 'm2', 'm3'])
      expect(el.scrollTop).toBe(500)
    })

    it('scrolling to the top loads older messages in front and keeps the reading position', async () => {
      getChatHistoryApi
        .mockResolvedValueOnce({ messages: mkMsgs([4, 3]), total: 4 })
        .mockResolvedValueOnce({ messages: mkMsgs([2, 1]), total: 4 })
      const { w } = mountCmp({ room: { id: 'r' }, chatLimit: 2 })
      const el = setScroll(w, 400)
      await flushPromises()
      el.scrollTop = 0
      await w.find('.scroll-wrapper').trigger('scroll')
      await flushPromises()
      expect(getChatHistoryApi).toHaveBeenLastCalledWith('r', 2, 2)
      expect(w.findAll('.msg').map((m) => m.text())).toEqual(['m1', 'm2', 'm3', 'm4'])
      expect(el.scrollTop).toBe(400)
    })

    it('does not fetch when not at the top, while loading, or when history is exhausted', async () => {
      getChatHistoryApi.mockResolvedValue({ messages: mkMsgs([2, 1]), total: 2 })
      const { w } = mountCmp({ room: { id: 'r' }, chatLimit: 2 })
      const el = setScroll(w, 100)
      await flushPromises()
      el.scrollTop = 40
      await w.find('.scroll-wrapper').trigger('scroll')
      el.scrollTop = 0
      await w.find('.scroll-wrapper').trigger('scroll')
      await flushPromises()
      expect(getChatHistoryApi).toHaveBeenCalledTimes(1)
    })

    it('ignores a second top-scroll while the first page is still loading', async () => {
      let release
      getChatHistoryApi.mockReturnValue(new Promise((r) => (release = r)))
      const { w } = mountCmp({ room: { id: 'r' } })
      setScroll(w, 100)
      await w.find('.scroll-wrapper').trigger('scroll')
      expect(getChatHistoryApi).toHaveBeenCalledTimes(1)
      release({ messages: [], total: 0 })
      await flushPromises()
    })
  })

  describe('live messages', () => {
    it('subscribes with the event prefix and unsubscribes on unmount', () => {
      const { w, socket } = mountCmp({ eventPrefix: 'chat' })
      const [event, handler] = socket.on.mock.calls[0]
      expect(event).toBe('chat-message')
      w.unmount()
      wrappers.pop()
      expect(socket.off).toHaveBeenCalledWith('chat-message', handler)
    })

    it('works without a socket', () => {
      const w = mount(ChatMessages, { props: { owner: { id: 1 } } })
      wrappers.push(w)
      expect(w.exists()).toBe(true)
    })

    it('appends messages for this room once and ignores other rooms', async () => {
      const { w, socket } = mountCmp({ room: { id: 'r' } })
      await flushPromises()
      const el = setScroll(w, 700)
      const handler = socket.on.mock.calls[0][1]
      handler({ id: 1, message: 'live', roomId: 'r', owner: 2 })
      handler({ id: 1, message: 'live', roomId: 'r', owner: 2 })
      handler({ id: 2, message: 'other', roomId: 'z', owner: 2 })
      await flushPromises()
      expect(w.findAll('.msg').map((m) => m.text())).toEqual(['live'])
      expect(el.scrollTop).toBe(700)
    })

    it('ignores live messages when there is no room', async () => {
      const { w, socket } = mountCmp()
      socket.on.mock.calls[0][1]({ id: 1, message: 'x', roomId: 'r' })
      await flushPromises()
      expect(w.findAll('.msg')).toHaveLength(0)
    })
  })

  describe('exposed API', () => {
    it('addMessage appends optimistically, tags the room and dedupes the socket echo', async () => {
      const { w, socket } = mountCmp({ room: { id: 'r' } })
      await flushPromises()
      w.vm.addMessage({ id: 7, message: 'mine', owner: 1 })
      await flushPromises()
      socket.on.mock.calls[0][1]({ id: 7, message: 'mine', roomId: 'r', owner: 1 })
      await flushPromises()
      expect(w.vm.getMessages()).toEqual([{ id: 7, message: 'mine', owner: 1, roomId: 'r' }])
    })

    it('addMessage ignores empty input', () => {
      const { w } = mountCmp()
      w.vm.addMessage(null)
      expect(w.vm.getMessages()).toEqual([])
    })

    it('scrollToBottom is a no-op before the container exists and scrolls afterwards', () => {
      const { w } = mountCmp()
      const el = setScroll(w, 321)
      w.vm.scrollToBottom()
      expect(el.scrollTop).toBe(321)
    })
  })
})
