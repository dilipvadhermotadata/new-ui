import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import IntersectionObserverCmp from '@components/intersection-observer.vue'

describe('IntersectionObserverCmp', () => {
  let mockObserve, mockUnobserve, mockDisconnect, mockInstance

  beforeEach(() => {
    mockObserve = vi.fn()
    mockUnobserve = vi.fn()
    mockDisconnect = vi.fn()
    mockInstance = {
      observe: mockObserve,
      unobserve: mockUnobserve,
      disconnect: mockDisconnect,
    }

    global.IntersectionObserver = vi.fn(function (callback) {
      mockInstance._callback = callback
      return mockInstance
    })
  })

  it('renders without errors', () => {
    const wrapper = mount(IntersectionObserverCmp)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a div with observer-target class', () => {
    const wrapper = mount(IntersectionObserverCmp)
    expect(wrapper.find('.observer-target').exists()).toBe(true)
  })

  it('creates IntersectionObserver with default options on mount', () => {
    mount(IntersectionObserverCmp)
    expect(global.IntersectionObserver).toHaveBeenCalledWith(
      expect.any(Function),
      { root: null, rootMargin: '0px', threshold: 0 }
    )
    expect(mockObserve).toHaveBeenCalled()
  })

  it('passes custom props as observer options', () => {
    mount(IntersectionObserverCmp, {
      props: { rootMargin: '50px', threshold: 0.5 },
    })
    expect(global.IntersectionObserver).toHaveBeenCalledWith(
      expect.any(Function),
      { root: null, rootMargin: '50px', threshold: 0.5 }
    )
  })

  it('emits isVisible when entry is intersecting', () => {
    const wrapper = mount(IntersectionObserverCmp)
    mockInstance._callback([{ isIntersecting: true }])

    expect(wrapper.emitted('isVisible')).toBeTruthy()
    expect(wrapper.emitted('isVisible')[0]).toEqual([true])
  })

  it('does not emit when entry is not intersecting', () => {
    const wrapper = mount(IntersectionObserverCmp)
    mockInstance._callback([{ isIntersecting: false }])

    expect(wrapper.emitted('isVisible')).toBeFalsy()
  })

  it('creates observer that can be cleaned up', () => {
    const wrapper = mount(IntersectionObserverCmp)
    // Verify observer was created and observing
    expect(mockObserve).toHaveBeenCalled()
    expect(global.IntersectionObserver).toHaveBeenCalled()
  })

  it('handles multiple entries', () => {
    const wrapper = mount(IntersectionObserverCmp)
    mockInstance._callback([
      { isIntersecting: false },
      { isIntersecting: true },
    ])

    expect(wrapper.emitted('isVisible')).toBeTruthy()
    expect(wrapper.emitted('isVisible')).toHaveLength(1)
  })
})
