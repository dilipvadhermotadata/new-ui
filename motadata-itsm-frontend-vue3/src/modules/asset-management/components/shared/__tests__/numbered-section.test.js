import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import NumberedSection from '../numbered-section.vue'

describe('NumberedSection', () => {
  it('renders the title text passed via the title prop', () => {
    const wrapper = mount(NumberedSection, {
      props: { title: 'Basic Information' },
    })
    expect(wrapper.find('.numbered-section__title').text()).toBe('Basic Information')
  })

  it('renders default slot content', () => {
    const wrapper = mount(NumberedSection, {
      props: { title: 'Conditions' },
      slots: { default: '<div class="slot-content">Body</div>' },
    })
    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(wrapper.text()).toContain('Body')
  })

  // TFS-43110 (Issue 3): the circular numbered badge next to the section
  // title didn't align with the UI and was removed — guard against it
  // coming back.
  it('does not render a numbered badge', () => {
    const wrapper = mount(NumberedSection, {
      props: { title: 'Actions' },
    })
    expect(wrapper.find('.numbered-section__badge').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('1')
  })

  it('does not declare a number prop', () => {
    expect(NumberedSection.props).not.toHaveProperty('number')
  })

  it('title prop is required', () => {
    expect(NumberedSection.props.title.required).toBe(true)
  })
})
