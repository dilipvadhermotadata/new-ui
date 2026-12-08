import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoExpand from '../_base-expand.vue'

describe('FlotoExpand', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const factory = (slots = {}) =>
    shallowMount(FlotoExpand, {
      slots,
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = factory({ default: '<div>Expandable Content</div>' })
    expect(wrapper.text()).toContain('Expandable Content')
  })

  it('uses a transition with name "expand"', () => {
    const wrapper = factory()
    const transition = wrapper.find('transition-stub')
    expect(transition.exists()).toBe(true)
    expect(transition.attributes('name')).toBe('expand')
  })

  it('enter function sets element styles for measurement', () => {
    const wrapper = factory()
    const element = document.createElement('div')

    // Mock getComputedStyle
    const originalGetComputedStyle = window.getComputedStyle
    window.getComputedStyle = vi.fn()
      .mockReturnValueOnce({ width: '200px' })
      .mockReturnValueOnce({ height: '100px' })

    wrapper.vm.enter(element)

    // After enter, height should be set to 0 (jsdom normalizes to '0px')
    expect(element.style.height).toBe('0px')

    // After setTimeout fires, height should be set to measured value
    vi.advanceTimersByTime(0)
    expect(element.style.height).toBe('100px')

    window.getComputedStyle = originalGetComputedStyle
  })

  it('afterEnter sets height to auto', () => {
    const wrapper = factory()
    const element = document.createElement('div')
    element.style.height = '100px'

    wrapper.vm.afterEnter(element)
    expect(element.style.height).toBe('auto')
  })

  it('leave function sets element height then transitions to 0', () => {
    const wrapper = factory()
    const element = document.createElement('div')

    const originalGetComputedStyle = window.getComputedStyle
    window.getComputedStyle = vi.fn().mockReturnValue({ height: '150px' })

    wrapper.vm.leave(element)

    // Initially set to computed height
    expect(element.style.height).toBe('150px')

    // After setTimeout, set to 0 (jsdom normalizes to '0px')
    vi.advanceTimersByTime(0)
    expect(element.style.height).toBe('0px')

    window.getComputedStyle = originalGetComputedStyle
  })
})
