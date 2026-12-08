import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, reactive } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'
import { CHAT_WINDOW, FLOATING_BUTTON } from '../../constants/index'

const h = vi.hoisted(() => ({ portal: false, focus: vi.fn(), sendInit: vi.fn() }))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: h.portal } }),
}))
vi.mock('../../utils/websocket-helpers', () => ({ sendAgentInitToWebSocket: h.sendInit }))

const { ChatBodyStub, ChatHeaderStub } = await vi.hoisted(async () => {
  const { defineComponent, h: vh } = await import('vue')
  return {
    ChatBodyStub: defineComponent({
      name: 'ChatBody',
      props: ['showSessionHistory', 'isStreaming', 'isWaitingForHuman'],
      emits: ['send', 'stop', 'close-history'],
      setup(_, { expose }) {
        expose({ focus: (...a) => globalThis.__focus?.(...a) })
        return () => vh('div', { class: 'chat-body' })
      },
    }),
    ChatHeaderStub: defineComponent({
      name: 'ChatHeader',
      props: ['title', 'isMinimized', 'isStreaming', 'isPanelMode'],
      emits: [
        'minimize',
        'maximize',
        'close',
        'clear',
        'toggle-panel-mode',
        'toggle-history',
        'new-chat',
      ],
      setup: () => () => vh('div', { class: 'chat-header' }),
    }),
  }
})
vi.mock('../ChatBody.vue', () => ({ default: ChatBodyStub }))
vi.mock('../ChatHeader.vue', () => ({ default: ChatHeaderStub }))

import ChatWindow from '../ChatWindow.vue'

describe('ChatWindow behaviour', () => {
  let wrappers
  let errors
  let target

  beforeEach(() => {
    wrappers = []
    errors = []
    h.portal = false
    h.focus.mockReset()
    h.sendInit.mockReset().mockResolvedValue(undefined)
    globalThis.__focus = h.focus
  })
  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    target?.remove()
    target = null
    delete globalThis.__focus
    expect(errors).toEqual([])
  })

  function mountCmp(props = {}, overrides = {}) {
    const aiChat = createMockAiChat({ isOpen: ref(true), ...overrides })
    const w = mount(ChatWindow, {
      props,
      attachTo: document.body,
      global: {
        provide: { [AI_CHAT_INJECTION_KEY]: aiChat },
        config: { errorHandler: (e) => errors.push(e) },
      },
    })
    wrappers.push(w)
    return { w, aiChat }
  }

  function addTarget() {
    target = document.createElement('div')
    target.id = 'ai-panel-target'
    document.body.appendChild(target)
  }

  it.each([
    ['minimize', 'minimize'],
    ['maximize', 'maximize'],
    ['close', 'close'],
    ['clear', 'clearChat'],
    ['toggle-panel-mode', 'togglePanelMode'],
  ])('header %s event calls aiChat.%s', async (evt, method) => {
    const fn = vi.fn()
    const { w } = mountCmp({}, { [method]: fn })
    await w.findComponent(ChatHeaderStub).vm.$emit(evt)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('body send forwards the message and stop cancels generation', async () => {
    const sendMessage = vi.fn()
    const stopGeneration = vi.fn()
    const { w } = mountCmp({}, { sendMessage, stopGeneration })
    const body = w.findComponent(ChatBodyStub)
    await body.vm.$emit('send', 'hello')
    await body.vm.$emit('stop')
    expect(sendMessage).toHaveBeenCalledWith('hello')
    expect(stopGeneration).toHaveBeenCalled()
  })

  it('toggle-history shows session history in the body and close-history hides it', async () => {
    const { w } = mountCmp()
    await w.findComponent(ChatHeaderStub).vm.$emit('toggle-history')
    expect(w.findComponent(ChatBodyStub).props('showSessionHistory')).toBe(true)
    await w.findComponent(ChatBodyStub).vm.$emit('close-history')
    expect(w.findComponent(ChatBodyStub).props('showSessionHistory')).toBe(false)
  })

  it.each([
    ['technician', false],
    ['portal', true],
  ])('new chat resets session, clears elicitation and sends init for %s', async (_n, portal) => {
    h.portal = portal
    const startNewSession = vi.fn()
    const clearElicitation = vi.fn()
    const { w, aiChat } = mountCmp({}, { startNewSession, webSocket: { clearElicitation } })
    await w.findComponent(ChatHeaderStub).vm.$emit('toggle-history')
    await w.findComponent(ChatHeaderStub).vm.$emit('new-chat')
    await flushPromises()
    expect(startNewSession).toHaveBeenCalled()
    expect(clearElicitation).toHaveBeenCalled()
    expect(h.sendInit).toHaveBeenCalledWith(aiChat, portal)
    expect(w.findComponent(ChatBodyStub).props('showSessionHistory')).toBe(false)
  })

  it('new chat works when the websocket has no clearElicitation', async () => {
    const { w } = mountCmp({}, { webSocket: undefined })
    await w.findComponent(ChatHeaderStub).vm.$emit('new-chat')
    await flushPromises()
    expect(h.sendInit).toHaveBeenCalled()
  })

  it('passes title, streaming, waiting and minimized state to the children', () => {
    const { w } = mountCmp(
      { title: 'Bot' },
      { isStreaming: ref(true), isWaitingForHuman: ref(true), isMinimized: ref(true) }
    )
    const header = w.findComponent(ChatHeaderStub)
    expect(header.props()).toMatchObject({
      title: 'Bot',
      isMinimized: true,
      isStreaming: true,
      isPanelMode: false,
    })
    expect(w.findComponent(ChatBodyStub).props()).toMatchObject({
      isStreaming: true,
    })
    expect(w.findComponent(ChatBodyStub).isVisible()).toBe(false)
  })

  describe('float window geometry', () => {
    it('anchors bottom-right when the button has no saved position', () => {
      const { w } = mountCmp()
      const style = w.find('.ai-chatbot-container').attributes('style')
      expect(style).toContain(`right: ${FLOATING_BUTTON.margin}px`)
      expect(style).toContain(`bottom: ${FLOATING_BUTTON.margin + FLOATING_BUTTON.size + 16}px`)
      expect(style).toContain(`height: ${CHAT_WINDOW.height}px`)
    })

    it('collapses to auto height when minimized in the default position', () => {
      const { w } = mountCmp({}, { isMinimized: ref(true) })
      const el = w.find('.ai-chatbot-container')
      expect(el.attributes('style')).toContain('height: auto')
      expect(el.classes()).toContain('!h-auto')
    })

    it('places the window above the button and clamps it inside the viewport', () => {
      window.innerWidth = 1000
      const pos = reactive({ x: 900, y: 900 })
      const { w } = mountCmp({}, { position: pos })
      const style = w.find('.ai-chatbot-container').attributes('style')
      const left = Math.min(900, 1000 - CHAT_WINDOW.width - FLOATING_BUTTON.margin)
      const top = Math.max(
        FLOATING_BUTTON.margin,
        900 - CHAT_WINDOW.height - FLOATING_BUTTON.margin
      )
      expect(style).toContain(`left: ${left}px`)
      expect(style).toContain(`top: ${top}px`)
    })

    it('keeps the top margin when the button sits near the top and minimized height is auto', () => {
      const pos = reactive({ x: 10, y: 5 })
      const { w } = mountCmp({}, { position: pos, isMinimized: ref(true) })
      const style = w.find('.ai-chatbot-container').attributes('style')
      expect(style).toContain(`top: ${FLOATING_BUTTON.margin}px`)
      expect(style).toContain('left: 10px')
      expect(style).toContain('height: auto')
    })
  })

  describe('focus after streaming', () => {
    it('focuses the float body when streaming ends', async () => {
      const isStreaming = ref(true)
      mountCmp({}, { isStreaming })
      isStreaming.value = false
      await flushPromises()
      expect(h.focus).toHaveBeenCalledTimes(1)
    })

    it('does not focus when streaming starts', async () => {
      const isStreaming = ref(false)
      mountCmp({}, { isStreaming })
      isStreaming.value = true
      await flushPromises()
      expect(h.focus).not.toHaveBeenCalled()
    })

    it('focuses the panel body when streaming ends in panel mode', async () => {
      addTarget()
      const isStreaming = ref(true)
      mountCmp({}, { isStreaming, isPanelMode: ref(true) })
      await flushPromises()
      isStreaming.value = false
      await flushPromises()
      expect(h.focus).toHaveBeenCalledTimes(1)
    })
  })

  describe('panel mode', () => {
    it('teleports into #ai-panel-target when it exists', async () => {
      addTarget()
      const { w } = mountCmp({}, { isPanelMode: ref(true) })
      await flushPromises()
      expect(target.querySelector('.ai-chatbot-container')).not.toBeNull()
      expect(w.find('.fixed').exists()).toBe(false)
    })

    it('renders nothing while the panel target is missing', async () => {
      const { w } = mountCmp({}, { isPanelMode: ref(true) })
      await flushPromises()
      expect(document.querySelector('.ai-chatbot-container')).toBeNull()
      expect(w.find('.fixed').exists()).toBe(false)
    })

    it('starts teleporting once the target appears and stops when it is removed', async () => {
      const { w } = mountCmp({}, { isPanelMode: ref(true) })
      await flushPromises()
      addTarget()
      await flushPromises()
      expect(target.querySelector('.ai-chatbot-container')).not.toBeNull()
      target.remove()
      await flushPromises()
      expect(document.querySelector('.ai-chatbot-container')).toBeNull()
      expect(w.exists()).toBe(true)
    })

    it('wires the panel header and body events to aiChat', async () => {
      addTarget()
      const close = vi.fn()
      const sendMessage = vi.fn()
      const { w } = mountCmp({}, { isPanelMode: ref(true), close, sendMessage })
      await flushPromises()
      const header = w.findComponent(ChatHeaderStub)
      await header.vm.$emit('close')
      await w.findComponent(ChatBodyStub).vm.$emit('send', 'hi')
      expect(close).toHaveBeenCalled()
      expect(sendMessage).toHaveBeenCalledWith('hi')
      expect(header.props('isPanelMode')).toBe(true)
    })

    it.each([
      ['minimize', 'minimize'],
      ['maximize', 'maximize'],
      ['clear', 'clearChat'],
      ['toggle-panel-mode', 'togglePanelMode'],
    ])('panel header %s calls aiChat.%s', async (evt, method) => {
      addTarget()
      const fn = vi.fn()
      const { w } = mountCmp({}, { isPanelMode: ref(true), [method]: fn })
      await flushPromises()
      await w.findComponent(ChatHeaderStub).vm.$emit(evt)
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('panel history, new chat, stop and close-history are wired', async () => {
      addTarget()
      const startNewSession = vi.fn()
      const stopGeneration = vi.fn()
      const { w } = mountCmp({}, { isPanelMode: ref(true), startNewSession, stopGeneration })
      await flushPromises()
      const header = w.findComponent(ChatHeaderStub)
      await header.vm.$emit('toggle-history')
      expect(w.findComponent(ChatBodyStub).props('showSessionHistory')).toBe(true)
      await w.findComponent(ChatBodyStub).vm.$emit('close-history')
      expect(w.findComponent(ChatBodyStub).props('showSessionHistory')).toBe(false)
      await w.findComponent(ChatBodyStub).vm.$emit('stop')
      expect(stopGeneration).toHaveBeenCalled()
      await header.vm.$emit('new-chat')
      await flushPromises()
      expect(startNewSession).toHaveBeenCalled()
    })

    it('treats a missing isPanelMode ref as float mode', () => {
      const { w } = mountCmp({}, { isPanelMode: undefined })
      expect(w.find('.fixed').exists()).toBe(true)
    })
  })

  it('hides the window entirely when closed', () => {
    const { w } = mountCmp({}, { isOpen: ref(false) })
    expect(w.find('.ai-chatbot-container').exists()).toBe(false)
  })
})
