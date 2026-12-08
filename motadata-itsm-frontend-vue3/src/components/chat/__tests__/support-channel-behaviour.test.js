import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, defineComponent, h } from 'vue'

const c = vi.hoisted(() => ({ loggedIn: true, showBox: vi.fn() }))

vi.mock('@utils/auth', () => ({ isLoggedIn: () => c.loggedIn }))
vi.mock('@utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('../chat-api', () => ({
  getRequesterChatSessionApi: vi.fn(),
  createRequesterChatSessionApi: vi.fn(),
  clearOldAndCreateNewChatSessionApi: vi.fn(),
  guestUserChatWithTechnicianCreateNewChatSessionApi: vi.fn(),
}))

const { Human, Bot } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Human: defineComponent({
      name: 'HumanSupportChannel',
      props: ['guestUserChannel', 'socketPath'],
      setup(_, { expose }) {
        expose({ handleShowBox: () => globalThis.__showBox() })
        return () => h('div', { class: 'human' })
      },
    }),
    Bot: defineComponent({
      name: 'AIBotSupportChannel',
      props: ['ongoingChat', 'channel', 'historyMessages', 'missedChat'],
      emits: ['start-new-conversation'],
      setup: () => () => h('div', { class: 'bot' }),
    }),
  }
})
vi.mock('../human-support-channel.vue', () => ({ default: Human }))
vi.mock('../ai-bot/ai-bot-support-channel.vue', () => ({ default: Bot }))

import SupportChannel from '../support-channel.vue'
import Bus from '@utils/emitter'
import {
  getRequesterChatSessionApi,
  createRequesterChatSessionApi,
  clearOldAndCreateNewChatSessionApi,
  guestUserChatWithTechnicianCreateNewChatSessionApi,
} from '../chat-api'

const wrappers = []
let errors

function mountCmp(config) {
  const cfg = ref(config)
  const w = mount(SupportChannel, {
    props: { socketPath: '/sock' },
    global: { provide: { chatConfig: cfg }, config: { errorHandler: (e) => errors.push(e) } },
  })
  wrappers.push(w)
  return { w, cfg }
}
const busHandler = (name) => Bus.on.mock.calls.find(([e]) => e === name)[1]

beforeEach(() => {
  errors = []
  c.loggedIn = true
  globalThis.__showBox = c.showBox
  vi.clearAllMocks()
  getRequesterChatSessionApi.mockResolvedValue({ id: 'c1', status: 'ai_bot' })
  createRequesterChatSessionApi.mockResolvedValue({
    channel: { id: 'new' },
    history: [{ id: 1 }, { id: 2 }],
  })
  clearOldAndCreateNewChatSessionApi.mockResolvedValue({
    channel: { id: 'guest' },
    history: [{ id: 1 }, { id: 2 }],
  })
  guestUserChatWithTechnicianCreateNewChatSessionApi.mockResolvedValue({
    id: 'hum',
    status: 'on_going',
    history: [{ id: 5 }, { id: 6 }],
  })
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  delete globalThis.__showBox
  expect(errors).toEqual([])
})

describe('SupportChannel behaviour', () => {
  describe('which channel renders', () => {
    it('renders nothing when chat is disabled', async () => {
      const { w } = mountCmp({ enabled: false })
      await flushPromises()
      expect(w.find('.bot').exists()).toBe(false)
      expect(w.find('.human').exists()).toBe(false)
      expect(getRequesterChatSessionApi).not.toHaveBeenCalled()
    })

    it('renders the bot for a signed-in user whose session is with the bot', async () => {
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      expect(w.find('.bot').exists()).toBe(true)
      expect(w.find('.human').exists()).toBe(false)
      expect(w.findComponent(Bot).props('ongoingChat')).toBe(true)
    })

    it('renders only the human channel when bot support is off', async () => {
      const { w } = mountCmp({ enabled: true, botSupport: false })
      await flushPromises()
      expect(w.find('.human').exists()).toBe(true)
      expect(w.find('.bot').exists()).toBe(false)
      expect(w.findComponent(Human).props('socketPath')).toBe('/sock')
    })

    it('switches from the bot to the human channel once the session is handled by a person', async () => {
      getRequesterChatSessionApi.mockResolvedValue({ id: 'c1', status: 'on_going' })
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      expect(w.find('.human').exists()).toBe(true)
      expect(w.find('.bot').exists()).toBe(false)
    })
  })

  describe('session creation', () => {
    it('creates a requester session when none exists and loads its history oldest first', async () => {
      getRequesterChatSessionApi.mockRejectedValue(new Error('none'))
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      expect(createRequesterChatSessionApi).toHaveBeenCalled()
      expect(w.findComponent(Bot).props('channel')).toEqual({ id: 'new' })
      expect(w.findComponent(Bot).props('historyMessages')).toEqual([{ id: 2 }, { id: 1 }])
    })

    it('tolerates a created session without history', async () => {
      getRequesterChatSessionApi.mockRejectedValue(new Error('none'))
      createRequesterChatSessionApi.mockResolvedValue({ channel: { id: 'n' } })
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      expect(w.findComponent(Bot).props('historyMessages')).toEqual([])
    })

    it('guests always start from a cleared session', async () => {
      c.loggedIn = false
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      expect(getRequesterChatSessionApi).not.toHaveBeenCalled()
      expect(clearOldAndCreateNewChatSessionApi).toHaveBeenCalled()
      expect(w.findComponent(Bot).props('channel')).toEqual({ id: 'guest' })
      expect(w.findComponent(Bot).props('historyMessages')).toEqual([{ id: 2 }, { id: 1 }])
    })

    it('guest session without history yields no messages', async () => {
      c.loggedIn = false
      clearOldAndCreateNewChatSessionApi.mockResolvedValue({ channel: { id: 'g' } })
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      expect(w.findComponent(Bot).props('historyMessages')).toEqual([])
    })
  })

  it('starting a new conversation from the bot replaces the channel and history', async () => {
    const { w } = mountCmp({ enabled: true, botSupport: true })
    await flushPromises()
    await w.findComponent(Bot).vm.$emit('start-new-conversation', { channel: { id: 'again' } })
    expect(w.findComponent(Bot).props('channel')).toEqual({ id: 'again' })
    expect(w.findComponent(Bot).props('historyMessages')).toEqual([])
  })

  describe('transfer to a technician', () => {
    it('a signed-in user re-reads the session and opens the human chat box', async () => {
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      getRequesterChatSessionApi.mockResolvedValue({ id: 'c1', status: 'on_going' })
      busHandler('app:transfer-chat')({})
      await flushPromises()
      expect(w.find('.human').exists()).toBe(true)
      expect(c.showBox).toHaveBeenCalledTimes(1)
    })

    it('a guest opens a new technician session for the current channel', async () => {
      c.loggedIn = false
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      busHandler('app:transfer-chat')({})
      await flushPromises()
      expect(guestUserChatWithTechnicianCreateNewChatSessionApi).toHaveBeenCalledWith('guest')
      expect(w.findComponent(Human).props('guestUserChannel')).toMatchObject({ id: 'hum' })
      expect(w.vm.$.setupState.defaultMessages).toEqual([{ id: 6 }, { id: 5 }])
      expect(c.showBox).toHaveBeenCalled()
    })

    it('a guest transfer tolerates a response without history', async () => {
      c.loggedIn = false
      guestUserChatWithTechnicianCreateNewChatSessionApi.mockResolvedValue({
        id: 'h',
        status: 'on_going',
      })
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      busHandler('app:transfer-chat')({})
      await flushPromises()
      expect(w.vm.$.setupState.defaultMessages).toEqual([])
    })
  })

  describe('events and config changes', () => {
    it('a missed chat rebuilds the channel and flags it for the bot', async () => {
      const { w } = mountCmp({ enabled: true, botSupport: true })
      await flushPromises()
      busHandler('app:missed-chat')()
      await flushPromises()
      expect(w.findComponent(Bot).props('missedChat')).toBe(true)
    })

    it('turning chat off hides the channels and turning it on creates them', async () => {
      const { w, cfg } = mountCmp({ enabled: false, botSupport: true })
      await flushPromises()
      cfg.value = { enabled: true, botSupport: true }
      await flushPromises()
      expect(w.find('.bot').exists()).toBe(true)
      cfg.value = { enabled: false, botSupport: true }
      await flushPromises()
      expect(w.find('.bot').exists()).toBe(false)
    })

    it('stops listening to bus events when it goes away', () => {
      const { w } = mountCmp({ enabled: false })
      const transfer = busHandler('app:transfer-chat')
      const missed = busHandler('app:missed-chat')
      w.unmount()
      wrappers.pop()
      expect(Bus.off).toHaveBeenCalledWith('app:transfer-chat', transfer)
      expect(Bus.off).toHaveBeenCalledWith('app:missed-chat', missed)
    })
  })
})
