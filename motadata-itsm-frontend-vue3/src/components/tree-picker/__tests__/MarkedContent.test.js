import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import MarkedContent from '../MarkedContent.vue'

describe('MarkedContent', () => {
  const mountComponent = (props = {}) =>
    shallowMount(MarkedContent, { props })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name MarkedContent', () => {
    expect(mountComponent().vm.$options.name).toBe('MarkedContent')
  })

  it('renders slot when no highlightTerm', () => {
    const wrapper = shallowMount(MarkedContent, {
      props: { content: 'Hello' },
      slots: { default: '<span>slot content</span>' },
    })
    expect(wrapper.text()).toContain('slot content')
  })

  it('renders slot when no content', () => {
    const wrapper = shallowMount(MarkedContent, {
      props: { highlightTerm: 'test' },
      slots: { default: '<span>slot content</span>' },
    })
    expect(wrapper.text()).toContain('slot content')
  })

  it('highlights matching text when both content and highlightTerm provided', () => {
    const wrapper = mountComponent({
      content: 'Hello World',
      highlightTerm: 'World',
    })
    expect(wrapper.html()).toContain('<mark')
    expect(wrapper.html()).toContain('World')
  })

  it('handles case-insensitive highlighting', () => {
    const wrapper = mountComponent({
      content: 'Hello world',
      highlightTerm: 'WORLD',
    })
    expect(wrapper.html()).toContain('<mark')
  })

  it('escapes special regex characters in search term', () => {
    const wrapper = mountComponent({
      content: 'Hello (World)',
      highlightTerm: '(World)',
    })
    expect(wrapper.html()).toContain('<mark')
  })

  it('returns unmodified content when no match', () => {
    const wrapper = mountComponent({
      content: 'Hello World',
      highlightTerm: 'xyz',
    })
    expect(wrapper.text()).toContain('Hello World')
    expect(wrapper.html()).not.toContain('<mark')
  })
})
