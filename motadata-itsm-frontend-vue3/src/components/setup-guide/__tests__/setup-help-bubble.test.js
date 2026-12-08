import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import SetupHelpBubble from '../setup-help-bubble.vue'

describe('SetupHelpBubble', () => {
  it('renders without errors', () => {
    const wrapper = mount(SetupHelpBubble)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a div element', () => {
    const wrapper = mount(SetupHelpBubble)
    expect(wrapper.find('div').exists()).toBe(true)
  })

  it('contains placeholder comment content', () => {
    const wrapper = mount(SetupHelpBubble)
    expect(wrapper.html()).toContain('<!--')
  })
})
