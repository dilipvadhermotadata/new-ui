import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AiGeneratingIndicator from '../ai-generating-indicator.vue'

describe('AiGeneratingIndicator', () => {
  const createWrapper = (props = {}) => {
    return mount(AiGeneratingIndicator, { props })
  }

  // --- visibility ---
  it('renders when visible is true', () => {
    const wrapper = createWrapper({ visible: true })
    expect(wrapper.find('.ai-generating-indicator').exists()).toBe(true)
  })

  it('does not render content when visible is false', () => {
    const wrapper = createWrapper({ visible: false })
    expect(wrapper.find('.ai-generating-indicator').exists()).toBe(false)
  })

  it('visible defaults to true', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.ai-generating-indicator').exists()).toBe(true)
  })

  // --- text prop ---
  it('defaults text to Generating', () => {
    const wrapper = createWrapper({ visible: true })
    expect(wrapper.find('.ai-generating-text').text()).toBe('Generating')
  })

  it('renders custom text prop', () => {
    const wrapper = createWrapper({ visible: true, text: 'Thinking...' })
    expect(wrapper.find('.ai-generating-text').text()).toBe('Thinking...')
  })

  // --- iconName prop ---
  it('defaults iconName to tone-enhancer', () => {
    const wrapper = createWrapper({ visible: true })
    const mIcon = wrapper.findComponent({ name: 'MIcon' })
    expect(mIcon.exists()).toBe(true)
    expect(mIcon.attributes('name')).toBe('tone-enhancer')
  })

  it('passes custom iconName to MIcon', () => {
    const wrapper = createWrapper({ visible: true, iconName: 'sparkles' })
    const mIcon = wrapper.findComponent({ name: 'MIcon' })
    expect(mIcon.attributes('name')).toBe('sparkles')
  })

  // --- variant prop ---
  it('applies editor variant classes by default', () => {
    const wrapper = createWrapper({ visible: true })
    expect(wrapper.find('.ai-generating-indicator--editor').exists()).toBe(true)
  })

  it('sits 5px above the editor footer in the editor variant', () => {
    const wrapper = createWrapper({ visible: true })
    expect(wrapper.find('.ai-generating-indicator').classes()).toContain('bottom-1.25')
  })

  it('applies inline variant class when variant is inline', () => {
    const wrapper = createWrapper({ visible: true, variant: 'inline' })
    expect(wrapper.find('.ai-generating-indicator--inline').exists()).toBe(true)
    expect(wrapper.find('.ai-generating-indicator--editor').exists()).toBe(false)
  })

  it('does not apply inline class when variant is editor', () => {
    const wrapper = createWrapper({ visible: true, variant: 'editor' })
    expect(wrapper.find('.ai-generating-indicator--inline').exists()).toBe(false)
  })

  // --- animated dots ---
  it('renders exactly 3 animated dots', () => {
    const wrapper = createWrapper({ visible: true })
    expect(wrapper.findAll('.ai-generating-dots span').length).toBe(3)
  })

  // --- structure ---
  it('renders ai-generating-content container', () => {
    const wrapper = createWrapper({ visible: true })
    expect(wrapper.find('.ai-generating-content').exists()).toBe(true)
  })
})
