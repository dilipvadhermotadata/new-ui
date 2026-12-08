import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MarkedContent from '../MarkedContent.vue'

describe('MarkedContent', () => {
  it('renders slot when no highlightTerm', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: 'hello', highlightTerm: '' },
      slots: { default: '<span class="slot-content">slot text</span>' },
    })
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  it('renders slot when no content', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: '', highlightTerm: 'search' },
      slots: { default: '<span class="slot-content">slot text</span>' },
    })
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  it('highlights matching term with mark tag', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: 'Hello World', highlightTerm: 'World' },
    })
    expect(wrapper.find('mark.highlight-mark').exists()).toBe(true)
    expect(wrapper.find('mark.highlight-mark').text()).toBe('World')
  })

  it('highlight is case-insensitive', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: 'Hello World', highlightTerm: 'hello' },
    })
    expect(wrapper.find('mark.highlight-mark').exists()).toBe(true)
  })

  it('escapes special regex characters in highlightTerm', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: 'Price: $5.00', highlightTerm: '$5.00' },
    })
    expect(wrapper.find('mark.highlight-mark').exists()).toBe(true)
    expect(wrapper.find('mark.highlight-mark').text()).toBe('$5.00')
  })

  it('highlightedContent computed wraps all occurrences', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: 'cat and cat', highlightTerm: 'cat' },
    })
    const marks = wrapper.findAll('mark.highlight-mark')
    expect(marks.length).toBe(2)
  })

  it('renders plain text when no match', () => {
    const wrapper = mount(MarkedContent, {
      props: { content: 'Hello World', highlightTerm: 'xyz' },
    })
    expect(wrapper.find('mark').exists()).toBe(false)
    expect(wrapper.find('span').text()).toBe('Hello World')
  })
})
