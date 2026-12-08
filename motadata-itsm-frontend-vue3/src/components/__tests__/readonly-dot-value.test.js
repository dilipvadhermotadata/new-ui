import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ReadonlyDotValue from '../detail-field-row/readonly-dot-value.vue'

// FlotoDot is globally stubbed in tests/setup.js as <div class="stub-FlotoDot"><slot /></div>.
describe('ReadonlyDotValue', () => {
  it('renders the dot and text when text is provided', () => {
    const wrapper = mount(ReadonlyDotValue, { props: { text: 'Open', color: '#00ff00' } })
    expect(wrapper.find('.stub-FlotoDot').exists()).toBe(true)
    expect(wrapper.text()).toContain('Open')
  })

  it('passes the color prop through to FlotoDot', () => {
    // FlotoDot is globally stubbed (tests/setup.js) as a generic
    // render-through div with no declared props, so the passed prop shows up
    // as a plain DOM attribute on the stub root rather than via .props().
    const wrapper = mount(ReadonlyDotValue, { props: { text: 'Closed', color: '#ff0000' } })
    expect(wrapper.find('.stub-FlotoDot').attributes('bg')).toBe('#ff0000')
  })

  it('renders the fallback placeholder when text is absent', () => {
    const wrapper = mount(ReadonlyDotValue, { props: {} })
    expect(wrapper.find('.sidebar-v2-field-row-empty').exists()).toBe(true)
    expect(wrapper.text()).toBe('---')
  })

  it('does not render the dot when text is absent', () => {
    const wrapper = mount(ReadonlyDotValue, { props: {} })
    expect(wrapper.find('.stub-FlotoDot').exists()).toBe(false)
  })
})
