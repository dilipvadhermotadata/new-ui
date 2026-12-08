import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoFormItemReadOnly from '../_base-form-item-read-only.vue'

describe('FlotoFormItemReadOnly', () => {
  function mountComponent(options = {}) {
    return shallowMount(FlotoFormItemReadOnly, options)
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has read-only-item class', () => {
    const wrapper = mountComponent()
    expect(wrapper.classes()).toContain('read-only-item')
  })

  it('has ant-form-item class', () => {
    const wrapper = mountComponent()
    expect(wrapper.classes()).toContain('ant-form-item')
  })

  it('has ant-form-item-no-colon class', () => {
    const wrapper = mountComponent()
    expect(wrapper.classes()).toContain('ant-form-item-no-colon')
  })

  it('renders label from prop', () => {
    const wrapper = mountComponent({
      props: { label: 'Username' },
    })
    const label = wrapper.find('label')
    expect(label.exists()).toBe(true)
    expect(label.text()).toBe('Username')
    expect(label.attributes('title')).toBe('Username')
  })

  it('renders label slot content instead of prop', () => {
    const wrapper = mountComponent({
      props: { label: 'Prop Label' },
      slots: { label: '<span class="custom-label">Slot Label</span>' },
    })
    expect(wrapper.find('.custom-label').exists()).toBe(true)
    expect(wrapper.find('.custom-label').text()).toBe('Slot Label')
  })

  it('renders default slot content', () => {
    const wrapper = mountComponent({
      slots: { default: '<span class="value">John Doe</span>' },
    })
    expect(wrapper.find('.value').exists()).toBe(true)
    expect(wrapper.find('.value').text()).toBe('John Doe')
  })

  it('renders default slot in control wrapper', () => {
    const wrapper = mountComponent({
      slots: { default: 'Some value' },
    })
    const controlWrapper = wrapper.find('.ant-form-item-control-wrapper')
    expect(controlWrapper.exists()).toBe(true)
    expect(controlWrapper.text()).toBe('Some value')
  })

  it('renders label in label container', () => {
    const wrapper = mountComponent({
      props: { label: 'Email' },
    })
    const labelContainer = wrapper.find('.ant-form-item-label')
    expect(labelContainer.exists()).toBe(true)
    expect(labelContainer.find('label').text()).toBe('Email')
  })

  it('renders without label when label prop is undefined', () => {
    const wrapper = mountComponent()
    const label = wrapper.find('label')
    expect(label.exists()).toBe(true)
    expect(label.text()).toBe('')
  })
})
