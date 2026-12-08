import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoDotSeparator from '../_base-dot-separator.vue'

describe('FlotoDotSeparator', () => {
  it('renders an svg element', () => {
    const wrapper = shallowMount(FlotoDotSeparator)
    expect(wrapper.find('svg').exists()).toBe(true)
  })

  it('renders svg with correct dimensions', () => {
    const wrapper = shallowMount(FlotoDotSeparator)
    const svg = wrapper.find('svg')
    expect(svg.attributes('width')).toBe('4')
    expect(svg.attributes('height')).toBe('4')
    expect(svg.attributes('viewBox')).toBe('0 0 4 4')
  })

  it('renders a circle element inside svg', () => {
    const wrapper = shallowMount(FlotoDotSeparator)
    const circle = wrapper.find('circle')
    expect(circle.exists()).toBe(true)
    expect(circle.attributes('cx')).toBe('2')
    expect(circle.attributes('cy')).toBe('2')
    expect(circle.attributes('r')).toBe('2')
  })

  it('uses default color var(--neutral-light)', () => {
    const wrapper = shallowMount(FlotoDotSeparator)
    const circle = wrapper.find('circle')
    expect(circle.attributes('fill')).toBe('var(--neutral-light)')
  })

  it('accepts custom color prop', () => {
    const wrapper = shallowMount(FlotoDotSeparator, {
      props: { color: '#ff0000' },
    })
    const circle = wrapper.find('circle')
    expect(circle.attributes('fill')).toBe('#ff0000')
  })
})
