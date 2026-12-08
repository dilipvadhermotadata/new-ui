import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoDot from '../_base-dot.vue'

describe('FlotoDot', () => {
  it('renders with default props', () => {
    const wrapper = shallowMount(FlotoDot)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.element.style.backgroundColor).toBe('rgb(206, 206, 206)')
    expect(wrapper.element.style.height).toBe('8px')
    expect(wrapper.element.style.width).toBe('8px')
    expect(wrapper.element.style.minWidth).toBe('8px')
  })

  it('applies default dot class', () => {
    const wrapper = shallowMount(FlotoDot)
    expect(wrapper.classes()).toContain('dot')
  })

  it('accepts custom bg color', () => {
    const wrapper = shallowMount(FlotoDot, {
      props: { bg: '#ff0000' },
    })
    expect(wrapper.element.style.backgroundColor).toBe('rgb(255, 0, 0)')
  })

  it('accepts custom size', () => {
    const wrapper = shallowMount(FlotoDot, {
      props: { size: 24 },
    })
    expect(wrapper.element.style.height).toBe('24px')
    expect(wrapper.element.style.width).toBe('24px')
    expect(wrapper.element.style.minWidth).toBe('24px')
  })

  it('applies custom shape class', () => {
    const wrapper = shallowMount(FlotoDot, {
      props: { shape: 'square' },
    })
    expect(wrapper.classes()).toContain('square')
    expect(wrapper.classes()).not.toContain('dot')
  })

  it('emits click event when clicked', async () => {
    const wrapper = shallowMount(FlotoDot)
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('emits click multiple times on multiple clicks', async () => {
    const wrapper = shallowMount(FlotoDot)
    await wrapper.trigger('click')
    await wrapper.trigger('click')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(3)
  })
})
