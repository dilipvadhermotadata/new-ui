import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import BaseScrollView from '../_base-scroll-view.vue'

vi.mock('vue3-perfect-scrollbar', () => ({
  PerfectScrollbar: {
    name: 'PerfectScrollbar',
    template: '<div class="ps-mock"><slot /></div>',
    props: ['options'],
  },
}))

vi.mock('perfect-scrollbar/css/perfect-scrollbar.css', () => ({}))

describe('BaseScrollView', () => {
  const factory = (props = {}, opts = {}) =>
    shallowMount(BaseScrollView, {
      props,
      ...opts,
      global: { renderStubDefaultSlot: true, ...(opts.global || {}) },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has base-scroll-view-container class', () => {
    const wrapper = factory()
    expect(wrapper.classes()).toContain('base-scroll-view-container')
  })

  it('renders slot content', () => {
    const wrapper = factory({}, {
      slots: { default: '<p>Scroll content</p>' },
    })
    expect(wrapper.text()).toContain('Scroll content')
  })

  it('options computed has correct defaults', () => {
    const wrapper = factory()
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const options = ps.props('options')
    expect(options.wheelSpeed).toBe(1)
    expect(options.wheelPropagation).toBe(false)
    expect(options.minScrollbarLength).toBe(20)
    expect(options.maxScrollbarLength).toBeNull()
    expect(options.suppressScrollX).toBe(true)
    expect(options.suppressScrollY).toBe(false)
    expect(options.swipeEasing).toBe(true)
    expect(options.scrollingThreshold).toBe(1000)
    expect(options.useBothWheelAxes).toBe(false)
    expect(options.handlers).toEqual([
      'click-rail', 'drag-thumb', 'keyboard', 'wheel', 'touch',
    ])
  })

  it('showDuration prop default is 500', () => {
    const wrapper = factory()
    expect(wrapper.props('showDuration')).toBe(500)
  })

  it('accepts custom showDuration prop', () => {
    const wrapper = factory({ showDuration: 1000 })
    expect(wrapper.props('showDuration')).toBe(1000)
  })

  it('exposes getScrollElement returning the PerfectScrollbar root element', () => {
    const wrapper = factory()
    const ps = wrapper.findComponent({ name: 'PerfectScrollbar' })
    const el = wrapper.vm.getScrollElement()
    expect(el).toBeInstanceOf(HTMLElement)
    // It returns the scrollbar component's own root element (psRef.value.$el)
    expect(el).toBe(ps.element)
  })

  it('exposes scrollToTop alongside getScrollElement', () => {
    const wrapper = factory()
    expect(typeof wrapper.vm.scrollToTop).toBe('function')
    expect(typeof wrapper.vm.getScrollElement).toBe('function')
  })
})
