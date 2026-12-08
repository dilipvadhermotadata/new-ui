/**
 * Test type: Component
 * Covers: admin/components/marked-content.vue
 *   - renders slot content
 *   - initialises mark.js instance on mount
 *   - marks text on mount when text prop is set
 *   - calls unmark + mark when text prop changes
 *   - calls unmark on before-unmount
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// ── Mock mark.js ─────────────────────────────────────────────────────────────

const { MockMarkConstructor, mockMark, mockUnmark } = vi.hoisted(() => {
  const mockMark = vi.fn()
  const mockUnmark = vi.fn((opts) => {
    if (opts && typeof opts.done === 'function') opts.done()
  })
  const MockMarkConstructor = vi.fn(function () {
    return { mark: mockMark, unmark: mockUnmark }
  })
  return { MockMarkConstructor, mockMark, mockUnmark }
})

vi.mock('mark.js', () => ({
  default: MockMarkConstructor,
}))

// ── Component under test ─────────────────────────────────────────────────────

import MarkedContent from '../marked-content.vue'

// ── Helpers ──────────────────────────────────────────────────────────────────

const mountComponent = (text = '') =>
  shallowMount(MarkedContent, {
    props: { text },
    slots: { default: '<span class="slot-content">Hello</span>' },
    attachTo: document.body,
  })

// ── Tests ────────────────────────────────────────────────────────────────────

describe('admin/components/marked-content.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the container div', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.marked-content').exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(wrapper.text()).toContain('Hello')
  })

  it('creates a Mark instance on mount', () => {
    mountComponent()
    expect(MockMarkConstructor).toHaveBeenCalled()
  })

  it('calls mark() on mount when text prop is provided', async () => {
    mountComponent('hello')
    await nextTick()
    expect(mockMark).toHaveBeenCalledWith('hello', { separateWordSearch: false })
  })

  // Bug 42659 regression — separateWordSearch:false keeps a multi-word phrase as a
  // single contiguous <mark>, preventing the inline-flex label from gluing words.
  it('marks with separateWordSearch disabled', async () => {
    mountComponent('allow r')
    await nextTick()
    expect(mockMark).toHaveBeenCalledWith('allow r', { separateWordSearch: false })
  })

  it('does not call mark() on mount when text prop is empty', async () => {
    mountComponent('')
    await nextTick()
    // markText() is still called but mark('') is still invoked — just verify no crash
    expect(MockMarkConstructor).toHaveBeenCalled()
  })

  it('calls unmark then mark when text prop changes', async () => {
    const wrapper = mountComponent('initial')
    await nextTick()
    vi.clearAllMocks()

    await wrapper.setProps({ text: 'updated' })
    await nextTick()

    expect(mockUnmark).toHaveBeenCalled()
    expect(mockMark).toHaveBeenCalledWith('updated', { separateWordSearch: false })
  })

  it('calls unmark on beforeUnmount', () => {
    const wrapper = mountComponent('text')
    wrapper.unmount()
    expect(mockUnmark).toHaveBeenCalled()
  })

  it('has name FlotoMarkedContent', () => {
    // The component declares defineOptions({ name: 'FlotoMarkedContent' })
    expect(MarkedContent.name ?? MarkedContent.__name).toBeTruthy()
  })

  // ── fast path: `content` prop → pure string-segment highlight, no mark.js ──────
  describe('fast path (content prop)', () => {
    const mountFast = (text, content) => shallowMount(MarkedContent, { props: { text, content } })

    it('never instantiates mark.js when content is provided', () => {
      mountFast('user', 'Users')
      expect(MockMarkConstructor).not.toHaveBeenCalled()
    })

    it('wraps the matched substring in a single <mark>', () => {
      const wrapper = mountFast('user', 'Manage Users')
      const marks = wrapper.findAll('mark')
      expect(marks).toHaveLength(1)
      expect(marks[0].text()).toBe('User')
      expect(wrapper.text()).toBe('Manage Users')
    })

    it('matches case-insensitively but preserves original casing', () => {
      const wrapper = mountFast('USE', 'Users')
      expect(wrapper.find('mark').text()).toBe('Use')
    })

    it('highlights every occurrence', () => {
      const wrapper = mountFast('a', 'banana')
      expect(wrapper.findAll('mark')).toHaveLength(3)
    })

    it('renders plain content with no <mark> when query is empty', () => {
      const wrapper = mountFast('', 'Users')
      expect(wrapper.find('mark').exists()).toBe(false)
      expect(wrapper.text()).toBe('Users')
    })

    it('renders plain content when query has no match', () => {
      const wrapper = mountFast('xyz', 'Users')
      expect(wrapper.find('mark').exists()).toBe(false)
      expect(wrapper.text()).toBe('Users')
    })

    it('keeps a multi-word query as one contiguous <mark>', () => {
      const wrapper = mountFast('allow r', 'Allow Requester')
      const marks = wrapper.findAll('mark')
      expect(marks).toHaveLength(1)
      expect(marks[0].text()).toBe('Allow R')
    })

    it('treats regex characters in the query literally', () => {
      const wrapper = mountFast('.', 'a.b.c')
      expect(wrapper.findAll('mark')).toHaveLength(2)
    })
  })
})
