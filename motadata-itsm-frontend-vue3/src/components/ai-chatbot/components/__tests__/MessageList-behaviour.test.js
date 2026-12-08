import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

// Timestamps below 1000 are "Yesterday", the rest "Today"
vi.mock('@/utils/date', () => ({
  formatRelativeDate: (ts) => (ts < 1000 ? 'Yesterday' : 'Today'),
}))

vi.mock('@/components/ai/ai-gradient-icon.vue', () => ({
  default: { name: 'AiGradientIcon', template: '<span />' },
}))

const { stubFor } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    stubFor: (name, propNames = ['message', 'showAvatar']) =>
      defineComponent({
        name,
        props: propNames,
        setup(p) {
          return () =>
            h('div', {
              class: `stub-${name}`,
              'data-avatar': String(p.showAvatar),
              'data-id': p.message?.id ?? '',
              'data-tools': p.tools ? p.tools.map((t) => t.id).join(',') : '',
            })
        },
      }),
  }
})

vi.mock('../messages/AssistantMessage.vue', () => ({ default: stubFor('AssistantMessage') }))
vi.mock('../messages/StreamingMessage.vue', () => ({ default: stubFor('StreamingMessage') }))
vi.mock('../messages/SystemMessage.vue', () => ({ default: stubFor('SystemMessage') }))
vi.mock('../messages/ToolCallMessage.vue', () => ({ default: stubFor('ToolCallMessage') }))
vi.mock('../messages/UserMessage.vue', () => ({ default: stubFor('UserMessage') }))
vi.mock('../messages/WelcomeMessage.vue', () => ({
  default: stubFor('WelcomeMessage', ['agent', 'isTeam', 'disabled', 'onActionClick']),
}))
vi.mock('../messages/ToolCallGroup.vue', () => ({
  __esModule: true,
  default: stubFor('ToolCallGroup', ['tools', 'showAvatar', 'message']),
}))
vi.mock('../messages/ToolResultMessage.vue', () => ({
  __esModule: true,
  default: stubFor('ToolResultMessage'),
}))
vi.mock('../messages/ElicitationMessage.vue', () => ({
  __esModule: true,
  default: stubFor('ElicitationMessage', ['request']),
}))

import MessageList from '../MessageList.vue'

const wrappers = []
const msg = (id, role, extra = {}) => ({
  id,
  role,
  type: 'text',
  content: id,
  timestamp: 5000,
  ...extra,
})

function mountCmp(overrides = {}) {
  const aiChat = createMockAiChat(overrides)
  const w = mount(MessageList, {
    attachTo: document.body,
    global: {
      provide: { [AI_CHAT_INJECTION_KEY]: aiChat },
      stubs: {
        Transition: { template: '<div><slot /></div>' },
        TransitionGroup: { template: '<div><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  return { w, aiChat }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('MessageList getMessageComponent', () => {
  it('maps each role and type to its message component', async () => {
    const { w } = mountCmp({
      sortedMessages: ref([
        msg('u', 'user'),
        msg('a', 'assistant'),
        msg('s', 'system'),
        msg('x', 'unknown-role'),
        msg('r', 'assistant', { type: 'tool_result' }),
      ]),
    })
    await flushPromises()
    expect(w.find('.stub-UserMessage').attributes('data-id')).toBe('u')
    expect(w.find('.stub-SystemMessage').attributes('data-id')).toBe('s')
    const assistants = w.findAll('.stub-AssistantMessage').map((e) => e.attributes('data-id'))
    expect(assistants).toEqual(['a', 'x'])
    expect(w.find('.stub-ToolResultMessage').attributes('data-id')).toBe('r')
  })

  it('collapses consecutive tool calls into one group followed by their results', async () => {
    const { w } = mountCmp({
      sortedMessages: ref([
        msg('u', 'user'),
        msg('c1', 'assistant', { type: 'tool_call' }),
        msg('c2', 'assistant', { type: 'tool_call' }),
        msg('r1', 'tool', { type: 'tool_result' }),
        msg('raw', 'tool'),
        msg('final', 'assistant'),
      ]),
    })
    await flushPromises()
    const group = w.find('.stub-ToolCallGroup')
    expect(group.attributes('data-tools')).toBe('c1,c2')
    expect(w.findAll('.stub-ToolCallGroup').length).toBe(1)
    expect(w.find('.stub-ToolResultMessage').attributes('data-id')).toBe('r1')
    // raw role=tool content is shown as an assistant message after the group
    const order = w
      .findAll('[data-id], [data-tools]')
      .map((e) => e.attributes('data-id') || e.attributes('data-tools'))
    expect(order).toEqual(['u', 'c1,c2', 'r1', 'raw', 'final'])
  })

  it('renders a lone tool call inside a group (never as a bare ToolCallMessage)', async () => {
    const { w } = mountCmp({
      sortedMessages: ref([msg('c1', 'assistant', { type: 'tool_call' })]),
    })
    await flushPromises()
    expect(w.find('.stub-ToolCallGroup').attributes('data-tools')).toBe('c1')
    expect(w.find('.stub-ToolCallMessage').exists()).toBe(false)
  })
})

describe('MessageList date grouping and avatars', () => {
  it('renders one separator per date in order', async () => {
    const { w } = mountCmp({
      sortedMessages: ref([
        msg('old', 'user', { timestamp: 10 }),
        msg('new1', 'assistant', { timestamp: 5000 }),
        msg('new2', 'assistant', { timestamp: 6000 }),
      ]),
    })
    await flushPromises()
    const pills = w.findAll('.date-separator .date-pill').map((p) => p.text())
    expect(pills).toEqual(['Yesterday', 'Today'])
    const groups = w.findAll('.date-group')
    expect(groups[0].findAll('[data-id]').length).toBe(1)
    expect(groups[1].findAll('[data-id]').length).toBe(2)
  })

  it('shows the avatar only for the first AI message after a user message', async () => {
    const { w } = mountCmp({
      sortedMessages: ref([
        msg('u', 'user'),
        msg('a1', 'assistant'),
        msg('a2', 'assistant'),
        msg('u2', 'user'),
        msg('a3', 'assistant'),
      ]),
    })
    await flushPromises()
    const avatar = (id) => w.find(`[data-id="${id}"]`).attributes('data-avatar')
    expect(avatar('u')).toBe('false')
    expect(avatar('a1')).toBe('true')
    expect(avatar('a2')).toBe('false')
    expect(avatar('a3')).toBe('true')
  })

  it('shows the avatar for an AI message that opens a date group', async () => {
    const { w } = mountCmp({
      sortedMessages: ref([msg('a0', 'assistant', { timestamp: 10 })]),
    })
    await flushPromises()
    expect(w.find('[data-id="a0"]').attributes('data-avatar')).toBe('true')
  })
})

describe('MessageList streaming and elicitation', () => {
  it('shows the streaming avatar only when the last message is from the user', async () => {
    const messages = ref([msg('u', 'user')])
    const { w } = mountCmp({
      sortedMessages: messages,
      isStreaming: ref(true),
      currentStreamingMessage: ref({ id: 's', content: 'hi', role: 'assistant' }),
    })
    await flushPromises()
    expect(w.find('.stub-StreamingMessage').attributes('data-avatar')).toBe('true')
    messages.value = [msg('u', 'user'), msg('a', 'assistant')]
    await flushPromises()
    expect(w.find('.stub-StreamingMessage').attributes('data-avatar')).toBe('false')
  })

  it('hides streaming while tool calls run unless streamed content exists', async () => {
    const active = ref(true)
    const { w } = mountCmp({
      isStreaming: ref(true),
      currentStreamingMessage: ref(null),
      toolCalls: { hasActiveToolCalls: active },
    })
    await flushPromises()
    expect(w.find('.stub-StreamingMessage').exists()).toBe(false)
  })

  it('shows streaming during tool calls once content has arrived', async () => {
    const { w } = mountCmp({
      isStreaming: ref(true),
      currentStreamingMessage: ref({ id: 's', content: 'partial', role: 'assistant' }),
      toolCalls: { hasActiveToolCalls: ref(true) },
    })
    await flushPromises()
    expect(w.find('.stub-StreamingMessage').exists()).toBe(true)
  })

  it('renders the elicitation request from the websocket', async () => {
    const { w } = mountCmp({
      webSocket: { currentElicitation: ref({ id: 'e1' }) },
    })
    await flushPromises()
    expect(w.find('.stub-ElicitationMessage').exists()).toBe(true)
  })
})

describe('MessageList welcome actions', () => {
  it('sends the prompt of a clicked suggestion when the chat can send', async () => {
    const sendMessage = vi.fn()
    const { w } = mountCmp({
      selectedAgent: ref({ name: 'Bot' }),
      selectedAgentUuid: ref('a1'),
      sendMessage,
    })
    await flushPromises()
    const welcome = w.findComponent({ name: 'WelcomeMessage' })
    expect(welcome.props('disabled')).toBe(false)
    welcome.vm.$.vnode.props.onActionClick('Do it')
    welcome.vm.$.vnode.props.onActionClick('')
    expect(sendMessage).toHaveBeenCalledTimes(1)
    expect(sendMessage).toHaveBeenCalledWith('Do it')
  })

  it('does not send while streaming or before an agent is ready', async () => {
    const sendMessage = vi.fn()
    const { w } = mountCmp({
      selectedAgent: ref({ name: 'Bot' }),
      selectedAgentUuid: ref('a1'),
      agentInitReady: ref(false),
      sendMessage,
    })
    await flushPromises()
    const welcome = w.findComponent({ name: 'WelcomeMessage' })
    expect(welcome.props('disabled')).toBe(true)
    welcome.vm.$.vnode.props.onActionClick('Do it')
    expect(sendMessage).not.toHaveBeenCalled()
  })
})

describe('MessageList scrolling', () => {
  function sizeScroller(w, { scrollTop = 0, scrollHeight = 1000, clientHeight = 400 } = {}) {
    const el = w.find('.overflow-y-auto').element
    const state = { scrollTop, scrollHeight, clientHeight }
    Object.defineProperty(el, 'scrollTop', {
      configurable: true,
      get: () => state.scrollTop,
      set: (v) => {
        state.scrollTop = v
      },
    })
    Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => state.scrollHeight })
    Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => state.clientHeight })
    el.getBoundingClientRect = () => ({ top: 0 })
    return { el, state }
  }

  function stubGroupTops(w, tops) {
    w.findAll('.date-group').forEach((g, i) => {
      g.element.getBoundingClientRect = () => ({ top: tops[i] })
    })
  }

  const twoDays = () =>
    ref([msg('o', 'user', { timestamp: 10 }), msg('n', 'user', { timestamp: 5000 })])

  it('shows the sticky date of the group scrolled past and hides its inline separator', async () => {
    const { w } = mountCmp({ sortedMessages: twoDays() })
    await flushPromises()
    const { el } = sizeScroller(w, { scrollTop: 200 })
    stubGroupTops(w, [-150, 300])
    await el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    await nextTick()
    const sticky = w.find('.absolute.top-0 .date-pill')
    expect(sticky.text()).toBe('Yesterday')
    const seps = w.findAll('.date-separator')
    expect(seps[0].classes()).toContain('date-separator-hidden')
    expect(seps[1].classes()).not.toContain('date-separator-hidden')
  })

  it('advances the sticky date to the latest group above the top edge', async () => {
    const { w } = mountCmp({ sortedMessages: twoDays() })
    await flushPromises()
    const { el } = sizeScroller(w, { scrollTop: 500 })
    stubGroupTops(w, [-400, -5])
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    await nextTick()
    expect(w.find('.absolute.top-0 .date-pill').text()).toBe('Today')
  })

  it('clears the sticky date when scrolled near the top', async () => {
    const { w } = mountCmp({ sortedMessages: twoDays() })
    await flushPromises()
    const { el, state } = sizeScroller(w, { scrollTop: 200 })
    stubGroupTops(w, [-150, 300])
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    await nextTick()
    expect(w.find('.absolute.top-0').exists()).toBe(true)
    state.scrollTop = 10
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    await nextTick()
    expect(w.find('.absolute.top-0').exists()).toBe(false)
    expect(w.findAll('.date-separator-hidden').length).toBe(0)
  })

  it('throttles scroll handling into a single update per frame', async () => {
    const { w } = mountCmp({ sortedMessages: twoDays() })
    await flushPromises()
    const { el } = sizeScroller(w, { scrollTop: 200 })
    const spy = vi.fn(() => ({ top: -150 }))
    w.findAll('.date-group')[0].element.getBoundingClientRect = spy
    w.findAll('.date-group')[1].element.getBoundingClientRect = () => ({ top: 300 })
    el.dispatchEvent(new Event('scroll'))
    el.dispatchEvent(new Event('scroll'))
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('auto-scrolls to the bottom on a new message when the user is near the bottom', async () => {
    const messages = ref([msg('u', 'user')])
    const { w } = mountCmp({ sortedMessages: messages })
    await flushPromises()
    const { state } = sizeScroller(w, { scrollTop: 0, scrollHeight: 1000, clientHeight: 400 })
    messages.value = [...messages.value, msg('a', 'assistant')]
    await flushPromises()
    expect(state.scrollTop).toBe(600)
  })

  it('does not auto-scroll once the user scrolled up beyond the threshold', async () => {
    const messages = ref([msg('u', 'user')])
    const { w } = mountCmp({ sortedMessages: messages })
    await flushPromises()
    const { el, state } = sizeScroller(w, { scrollTop: 100, scrollHeight: 1000, clientHeight: 400 })
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    messages.value = [...messages.value, msg('a', 'assistant')]
    await flushPromises()
    expect(state.scrollTop).toBe(100)
  })

  it('re-enables auto-scroll when the user returns near the bottom', async () => {
    const messages = ref([msg('u', 'user')])
    const { w } = mountCmp({ sortedMessages: messages })
    await flushPromises()
    const { el, state } = sizeScroller(w, { scrollTop: 100, scrollHeight: 1000, clientHeight: 400 })
    el.dispatchEvent(new Event('scroll'))
    state.scrollTop = 500
    el.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(20)
    state.scrollTop = 450
    state.scrollHeight = 1200
    messages.value = [...messages.value, msg('a', 'assistant')]
    await flushPromises()
    expect(state.scrollTop).toBe(800)
  })

  it('follows streaming content but skips the jump when already at the bottom', async () => {
    const streaming = ref({ id: 's', content: 'a', role: 'assistant' })
    const { w } = mountCmp({ isStreaming: ref(true), currentStreamingMessage: streaming })
    await flushPromises()
    const { state } = sizeScroller(w, { scrollTop: 590, scrollHeight: 1000, clientHeight: 400 })
    streaming.value = { ...streaming.value, content: 'ab' }
    await flushPromises()
    expect(state.scrollTop).toBe(590)
    state.scrollHeight = 1500
    streaming.value = { ...streaming.value, content: 'abc' }
    await flushPromises()
    expect(state.scrollTop).toBe(1100)
  })
})
