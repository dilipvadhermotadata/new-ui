import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

// No external composables to mock for this component

import FontSizeHandler from '../font-size-handler.vue'

function mountComponent() {
  return mount(FontSizeHandler)
}

describe('FontSizeHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes setValueToVariables method', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(typeof state.setValueToVariables).toBe('function')
  })

  it('setValueToVariables does nothing when action is null', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.setValueToVariables(null)).not.toThrow()
  })

  it('setValueToVariables does nothing when action is undefined', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.setValueToVariables(undefined)).not.toThrow()
  })

  it('setValueToVariables with reset sets default values on root', () => {
    const mockRoot = { style: { setProperty: vi.fn() } }
    vi.spyOn(document, 'querySelector').mockReturnValue(mockRoot)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: () => '1rem',
    })

    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.setValueToVariables('reset')

    // 4 supported CSS variables should be set
    expect(mockRoot.style.setProperty).toHaveBeenCalledTimes(4)
    expect(mockRoot.style.setProperty).toHaveBeenCalledWith('--text-lg', '1.5rem')
    expect(mockRoot.style.setProperty).toHaveBeenCalledWith('--text-regular', '1rem')
    expect(mockRoot.style.setProperty).toHaveBeenCalledWith('--text-sm', '0.8rem')
    expect(mockRoot.style.setProperty).toHaveBeenCalledWith('--text-xs', '0.6rem')
  })

  it('setValueToVariables with increase adds 0.25 to current values', () => {
    const mockRoot = { style: { setProperty: vi.fn() } }
    vi.spyOn(document, 'querySelector').mockReturnValue(mockRoot)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: () => '1rem',
    })

    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.setValueToVariables('increase')

    // Each should be currentValue (1) + 0.25 = 1.25
    expect(mockRoot.style.setProperty).toHaveBeenCalledTimes(4)
    expect(mockRoot.style.setProperty).toHaveBeenCalledWith('--text-lg', '1.25rem')
  })

  it('setValueToVariables with decrease subtracts 0.25 from current values', () => {
    const mockRoot = { style: { setProperty: vi.fn() } }
    vi.spyOn(document, 'querySelector').mockReturnValue(mockRoot)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: () => '1rem',
    })

    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.setValueToVariables('decrease')

    // Each should be currentValue (1) - 0.25 = 0.75
    expect(mockRoot.style.setProperty).toHaveBeenCalledTimes(4)
    expect(mockRoot.style.setProperty).toHaveBeenCalledWith('--text-lg', '0.75rem')
  })
})
