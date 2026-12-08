import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AiGeneratingIndicator from '../ai-generating-indicator.vue'
import AiGradientIcon from '../ai-gradient-icon.vue'

describe('AiGeneratingIndicator', () => {
  it('renders when visible is true', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: true },
    })
    expect(wrapper.find('.ai-generating-indicator').exists()).toBe(true)
  })

  it('does not render when visible is false', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: false },
    })
    expect(wrapper.find('.ai-generating-indicator').exists()).toBe(false)
  })

  it('renders text prop', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: true, text: 'Processing...' },
    })
    expect(wrapper.find('.ai-generating-text').text()).toBe('Processing...')
  })

  it('defaults text to Generating', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: true },
    })
    expect(wrapper.find('.ai-generating-text').text()).toBe('Generating')
  })

  it('applies editor variant classes by default', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: true },
    })
    expect(wrapper.find('.ai-generating-indicator--editor').exists()).toBe(true)
  })

  it('applies inline variant class when variant is inline', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: true, variant: 'inline' },
    })
    expect(wrapper.find('.ai-generating-indicator--inline').exists()).toBe(true)
  })

  it('renders 3 animated dots', () => {
    const wrapper = mount(AiGeneratingIndicator, {
      props: { visible: true },
    })
    expect(wrapper.findAll('.ai-generating-dots span').length).toBe(3)
  })
})

describe('AiGradientIcon', () => {
  it('renders without errors', () => {
    const wrapper = mount(AiGradientIcon)
    expect(wrapper.exists()).toBe(true)
  })

  it('applies default variant class', () => {
    const wrapper = mount(AiGradientIcon, {
      props: { name: 'default' },
    })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--default')
  })

  it('applies variant class based on name prop', () => {
    const wrapper = mount(AiGradientIcon, {
      props: { name: 'ai-summarizer' },
    })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--ai-summarizer')
  })

  it('applies iconClass prop', () => {
    const wrapper = mount(AiGradientIcon, {
      props: { name: 'default', iconClass: 'custom-class' },
    })
    expect(wrapper.find('span').classes()).toContain('custom-class')
  })

  it('sets aria-label when provided', () => {
    const wrapper = mount(AiGradientIcon, {
      props: { ariaLabel: 'AI Icon' },
    })
    expect(wrapper.find('span').attributes('aria-label')).toBe('AI Icon')
    expect(wrapper.find('span').attributes('role')).toBe('img')
  })

  it('does not set aria-label when empty', () => {
    const wrapper = mount(AiGradientIcon, {
      props: { ariaLabel: '' },
    })
    expect(wrapper.find('span').attributes('aria-label')).toBeUndefined()
    expect(wrapper.find('span').attributes('role')).toBeUndefined()
  })
})
