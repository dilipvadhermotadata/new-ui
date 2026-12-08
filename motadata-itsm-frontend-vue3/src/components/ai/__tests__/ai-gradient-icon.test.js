import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AiGradientIcon from '../ai-gradient-icon.vue'

describe('AiGradientIcon', () => {
  const createWrapper = (props = {}) => {
    return mount(AiGradientIcon, { props })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name AiGradientIcon', () => {
    expect(AiGradientIcon.name || AiGradientIcon.__name).toBe('AiGradientIcon')
  })

  // --- name prop / variantClass ---
  it('applies default variant class when no name prop', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--default')
  })

  it('applies variant class based on name prop', () => {
    const wrapper = createWrapper({ name: 'ai-summarizer' })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--ai-summarizer')
  })

  it('applies variant class for response-generator', () => {
    const wrapper = createWrapper({ name: 'response-generator' })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--response-generator')
  })

  it('falls back to default when name is empty string', () => {
    const wrapper = createWrapper({ name: '' })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--default')
  })

  // --- iconClass prop ---
  it('applies iconClass string prop', () => {
    const wrapper = createWrapper({ iconClass: 'custom-class' })
    expect(wrapper.find('span').classes()).toContain('custom-class')
  })

  it('does not add extra class when iconClass is empty', () => {
    const wrapper = createWrapper({ iconClass: '' })
    // base class should still be present
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon')
  })

  // --- ariaLabel prop ---
  it('sets aria-label and role when ariaLabel is provided', () => {
    const wrapper = createWrapper({ ariaLabel: 'AI Icon' })
    const span = wrapper.find('span')
    expect(span.attributes('aria-label')).toBe('AI Icon')
    expect(span.attributes('role')).toBe('img')
  })

  it('does not set aria-label when ariaLabel is empty', () => {
    const wrapper = createWrapper({ ariaLabel: '' })
    const span = wrapper.find('span')
    expect(span.attributes('aria-label')).toBeUndefined()
    expect(span.attributes('role')).toBeUndefined()
  })

  it('does not set aria-label by default', () => {
    const wrapper = createWrapper()
    const span = wrapper.find('span')
    expect(span.attributes('aria-label')).toBeUndefined()
    expect(span.attributes('role')).toBeUndefined()
  })

  // --- base class ---
  it('always has ai-gradient-icon base class', () => {
    const wrapper = createWrapper({ name: 'chat' })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon')
  })

  // --- computed variantClass ---
  it('variantClass is reactive to name prop', async () => {
    const wrapper = createWrapper({ name: 'default' })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--default')
    await wrapper.setProps({ name: 'ask-ai' })
    expect(wrapper.find('span').classes()).toContain('ai-gradient-icon--ask-ai')
  })
})
