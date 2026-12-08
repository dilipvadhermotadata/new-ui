import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import BaseTriggerView from '../_base-trigger-view.vue'

const CustomIconStub = {
  name: 'CustomIcon',
  template: '<span class="stub-CustomIcon" />',
  props: ['name'],
}

const mountComponent = (opts = {}) =>
  shallowMount(BaseTriggerView, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        CustomIcon: CustomIconStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('BaseTriggerView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the dropdown-trigger class', () => {
    const wrapper = mountComponent()
    expect(wrapper.classes()).toContain('dropdown-trigger')
  })

  it('shows label text when lable prop is provided', () => {
    const wrapper = mountComponent({
      props: { lable: 'Test Label' },
    })
    expect(wrapper.find('.lable-text').exists()).toBe(true)
    expect(wrapper.find('.lable-text').text()).toBe('Test Label')
  })

  it('does not show label when lable prop is not provided', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.lable-text').exists()).toBe(false)
  })

  it('shows value text when value prop is provided', () => {
    const wrapper = mountComponent({
      props: { value: 'Test Value' },
    })
    expect(wrapper.find('.value-text').text()).toBe('Test Value')
  })

  it('applies secondary-trigger class when type is secondary', () => {
    const wrapper = mountComponent({
      props: { type: 'secondary' },
    })
    expect(wrapper.classes()).toContain('secondary-trigger')
  })

  it('does not apply secondary-trigger class when type is not secondary', () => {
    const wrapper = mountComponent({
      props: { type: 'primary' },
    })
    expect(wrapper.classes()).not.toContain('secondary-trigger')
  })

  it('shows icon container when iconName is provided', () => {
    const wrapper = mountComponent({
      props: { iconName: 'check' },
    })
    expect(wrapper.find('.icon-container').exists()).toBe(true)
  })

  it('does not show icon container when iconName is not provided', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.icon-container').exists()).toBe(false)
  })

  it('renders MIcon when iconName is provided and customIcon is false', () => {
    const wrapper = mountComponent({
      props: { iconName: 'check', customIcon: false },
    })
    const mIcon = wrapper.findComponent({ name: 'MIcon' })
    expect(mIcon.exists()).toBe(true)
  })

  it('renders lg size MIcon for secondary type', () => {
    const wrapper = mountComponent({
      props: { iconName: 'check', type: 'secondary' },
    })
    const mIcon = wrapper.findComponent({ name: 'MIcon' })
    expect(mIcon.attributes('size')).toBe('lg')
  })

  it('renders 2x size MIcon for non-secondary type', () => {
    const wrapper = mountComponent({
      props: { iconName: 'check', type: 'primary' },
    })
    const mIcon = wrapper.findComponent({ name: 'MIcon' })
    expect(mIcon.attributes('size')).toBe('2x')
  })

  it('renders slot content for lable slot', () => {
    const wrapper = mountComponent({
      props: { lable: 'Fallback Label' },
      slots: { lable: '<span class="custom-label">Custom</span>' },
    })
    expect(wrapper.find('.custom-label').exists()).toBe(true)
  })

  it('renders slot content for value slot', () => {
    const wrapper = mountComponent({
      slots: { value: '<span class="custom-value">Custom Value</span>' },
    })
    expect(wrapper.find('.custom-value').exists()).toBe(true)
  })
})
