import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const c = vi.hoisted(() => ({ chat: null }))
const copy = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('../../../utils/markdown', () => ({
  renderMarkdown: (x) => `<p>${x}</p>`,
  setupCopyCodeDelegation: vi.fn(),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard: copy }))
vi.mock('../../../composables/useAiChat', () => ({ useAiChat: () => c.chat }))

import AssistantMessage from '../AssistantMessage.vue'
import { setupCopyCodeDelegation } from '../../../utils/markdown'

const A = (id, content, extra = {}) => ({ id, role: 'assistant', type: 'text', content, ...extra })
const U = (id) => ({ id, role: 'user', type: 'text', content: 'q' })
const TOOL = (id) => ({ id, role: 'assistant', type: 'tool_call', content: 'tool' })

const wrappers = []
function mountMsg(message, props = {}) {
  const w = mount(AssistantMessage, {
    props: { message, ...props },
    global: {
      stubs: {
        MTooltip: slotStub('MTooltip'),
        AiGradientIcon: defineComponent({
          name: 'AiGradientIcon',
          setup: () => () => h('i', { class: 'gradient' }),
        }),
        CitationList: defineComponent({
          name: 'CitationList',
          props: ['references'],
          setup: () => () => h('div', { class: 'cites' }),
        }),
      },
    },
  })
  wrappers.push(w)
  return w
}
const copyBtn = (w) => w.find('button')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  copy.mockReset()
  c.chat = {
    messages: ref([]),
    isStreaming: ref(false),
    toolCalls: { hasActiveToolCalls: ref(false) },
    currentStreamingMessage: ref(null),
  }
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('AssistantMessage behaviour', () => {
  describe('copy button visibility', () => {
    it.each([
      ['finished final reply', [U('u'), A('a', 'hello')], {}, {}, true],
      ['actions turned off', [U('u'), A('a', 'hello')], {}, { showActions: false }, false],
      [
        'partial message',
        [U('u'), A('a', 'hello', { metadata: { isPartial: true } })],
        {},
        {},
        false,
      ],
      ['empty content', [U('u'), A('a', '   ')], {}, {}, false],
      [
        'later assistant reply in the same turn',
        [U('u'), A('a', 'one'), A('b', 'two'), U('u2')],
        {},
        {},
        false,
      ],
      [
        'tool call after it in the same turn',
        [U('u'), A('a', 'one'), TOOL('t'), U('u2')],
        {},
        {},
        true,
      ],
      [
        'earlier turn while a newer one streams',
        [U('u'), A('a', 'one'), U('u2'), A('b', 'two')],
        { streaming: true },
        {},
        true,
      ],
      ['final turn still streaming', [U('u'), A('a', 'one')], { streaming: true }, {}, false],
      ['final turn with a running tool', [U('u'), A('a', 'one')], { tools: true }, {}, false],
      [
        'final turn with a streaming message',
        [U('u'), A('a', 'one')],
        { current: { id: 'x' } },
        {},
        false,
      ],
      ['message not in the list', [], {}, {}, true],
    ])('%s', (_n, msgs, state, props, shown) => {
      c.chat.messages.value = msgs
      c.chat.isStreaming.value = !!state.streaming
      c.chat.toolCalls.hasActiveToolCalls.value = !!state.tools
      c.chat.currentStreamingMessage.value = state.current ?? null
      const id = msgs.find((m) => m.role === 'assistant')?.id ?? 'a'
      const content = msgs.find((m) => m.id === id)?.content ?? 'hello'
      const w = mountMsg(msgs.find((m) => m.id === id) ?? A('a', content), props)
      expect(copyBtn(w).exists()).toBe(shown)
    })

    it('treats a missing toolCalls helper as no active tool calls', () => {
      c.chat.toolCalls = undefined
      c.chat.messages.value = [U('u'), A('a', 'x')]
      expect(copyBtn(mountMsg(A('a', 'x'))).exists()).toBe(true)
    })
  })

  describe('copying', () => {
    it('copies the whole assistant turn, skipping tool calls and the user message', async () => {
      c.chat.messages.value = [U('u'), A('a1', 'first'), TOOL('t'), A('a2', 'second')]
      const w = mountMsg(A('a2', 'second'))
      await copyBtn(w).trigger('click')
      expect(copy).toHaveBeenCalledWith('first\n\nsecond')
      expect(w.emitted('copy')).toEqual([[true]])
    })

    it('copies only the message when it is not part of the list', async () => {
      c.chat.messages.value = []
      const w = mountMsg(A('zz', 'solo'))
      await copyBtn(w).trigger('click')
      expect(copy).toHaveBeenCalledWith('solo')
    })

    it('shows the copied state for two seconds then reverts', async () => {
      c.chat.messages.value = [U('u'), A('a', 'x')]
      const w = mountMsg(A('a', 'x'))
      expect(w.find('[name="copy"]').exists()).toBe(true)
      await copyBtn(w).trigger('click')
      expect(w.find('[name="check"]').exists()).toBe(true)
      expect(w.text()).toContain('copied')
      vi.advanceTimersByTime(2000)
      await w.vm.$nextTick()
      expect(w.find('[name="copy"]').exists()).toBe(true)
    })

    it('reports a failed copy', async () => {
      copy.mockImplementation(() => {
        throw new Error('denied')
      })
      c.chat.messages.value = [U('u'), A('a', 'x')]
      const w = mountMsg(A('a', 'x'))
      await copyBtn(w).trigger('click')
      expect(w.emitted('copy')).toEqual([[false]])
      expect(w.find('[name="check"]').exists()).toBe(false)
    })
  })

  describe('layout and content', () => {
    it('shows the AI icon or an aligned spacer', () => {
      expect(mountMsg(A('a', 'x')).find('.gradient').exists()).toBe(true)
      expect(mountMsg(A('a', 'x'), { showAvatar: false }).find('.gradient').exists()).toBe(false)
    })

    it('lists citations only when the message has references', () => {
      expect(mountMsg(A('a', 'x')).find('.cites').exists()).toBe(false)
      expect(
        mountMsg(A('a', 'x', { references: [] }))
          .find('.cites')
          .exists()
      ).toBe(false)
      const w = mountMsg(A('a', 'x', { references: [{ references: [] }] }))
      expect(w.find('.cites').exists()).toBe(true)
    })

    it('re-attaches code copy handlers when the rendered content changes', async () => {
      const w = mountMsg(A('a', 'x'))
      setupCopyCodeDelegation.mockClear()
      await w.setProps({ message: A('a', 'y') })
      expect(setupCopyCodeDelegation).toHaveBeenCalledTimes(1)
      expect(w.find('.message-text').html()).toContain('<p>y</p>')
    })
  })
})
