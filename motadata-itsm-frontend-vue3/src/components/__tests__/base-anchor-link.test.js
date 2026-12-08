import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoAnchorLink from '../_base-anchor-link.vue'

describe('FlotoAnchorLink', () => {
  it('renders an anchor element', () => {
    const wrapper = shallowMount(FlotoAnchorLink)
    expect(wrapper.find('a').exists()).toBe(true)
  })

  it('has role="button" attribute', () => {
    const wrapper = shallowMount(FlotoAnchorLink)
    expect(wrapper.find('a').attributes('role')).toBe('button')
  })

  it('has tabindex="0" attribute', () => {
    const wrapper = shallowMount(FlotoAnchorLink)
    expect(wrapper.find('a').attributes('tabindex')).toBe('0')
  })

  it('renders slot content', () => {
    const wrapper = shallowMount(FlotoAnchorLink, {
      slots: { default: 'Click me' },
    })
    expect(wrapper.text()).toBe('Click me')
  })

  it('renders HTML slot content', () => {
    const wrapper = shallowMount(FlotoAnchorLink, {
      slots: { default: '<span class="inner">Link text</span>' },
    })
    expect(wrapper.find('.inner').exists()).toBe(true)
    expect(wrapper.find('.inner').text()).toBe('Link text')
  })

  it('emits click event on click', async () => {
    const wrapper = shallowMount(FlotoAnchorLink)
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.emitted('click')[0][0]).toBeInstanceOf(Event)
  })

  it('emits click event on keydown.enter', async () => {
    const wrapper = shallowMount(FlotoAnchorLink)
    await wrapper.find('a').trigger('keydown.enter')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('emits click event on keydown.space', async () => {
    const wrapper = shallowMount(FlotoAnchorLink)
    await wrapper.find('a').trigger('keydown.space')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
