import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ReadonlyLinkValue from '../detail-field-row/readonly-link-value.vue'

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    props: ['disabled', 'placement'],
    template:
      '<div class="tooltip-stub" :data-disabled="String(!!disabled)"><slot name="trigger" /><span class="tooltip-content"><slot /></span></div>',
  },
}

describe('ReadonlyLinkValue', () => {
  it('renders an anchor with the given href and text', () => {
    const wrapper = mount(ReadonlyLinkValue, {
      props: { href: 'https://example.com', text: 'Example' },
      global: { stubs },
    })
    const anchor = wrapper.find('a')
    expect(anchor.exists()).toBe(true)
    expect(anchor.attributes('href')).toBe('https://example.com')
    expect(anchor.text()).toBe('Example')
    expect(anchor.attributes('title')).toBeUndefined()
    expect(wrapper.find('.tooltip-content').text()).toBe('Example')
    expect(wrapper.find('.tooltip-stub').attributes('data-disabled')).toBe('false')
  })

  it('opens the link in a new tab safely', () => {
    const wrapper = mount(ReadonlyLinkValue, {
      props: { href: 'https://example.com', text: 'Example' },
      global: { stubs },
    })
    const anchor = wrapper.find('a')
    expect(anchor.attributes('target')).toBe('_blank')
    expect(anchor.attributes('rel')).toBe('noopener noreferrer')
  })

  it('renders the fallback placeholder when href is missing (e.g. supportUrl absent)', () => {
    const wrapper = mount(ReadonlyLinkValue, { props: { text: 'Example' } })
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.find('.sidebar-v2-field-row-empty').exists()).toBe(true)
    expect(wrapper.text()).toBe('---')
  })

  it('renders the fallback placeholder when both href and text are undefined', () => {
    const wrapper = mount(ReadonlyLinkValue, { props: {} })
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toBe('---')
  })
})
