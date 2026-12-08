import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

import DeferredMount from '../deferred-mount.vue'

const mountIt = () =>
  mount(DeferredMount, {
    slots: {
      default: () => h('b', { class: 'real' }, 'real'),
      placeholder: () => h('i', { class: 'ph' }, 'ph'),
    },
  })

describe('DeferredMount', () => {
  let wrapper
  afterEach(() => {
    wrapper?.unmount()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('shows the placeholder first and the real content once idle', async () => {
    vi.useFakeTimers()
    wrapper = mountIt()
    expect(wrapper.find('.ph').exists()).toBe(true)
    expect(wrapper.find('.real').exists()).toBe(false)

    await vi.runAllTimersAsync()
    expect(wrapper.find('.real').exists()).toBe(true)
    expect(wrapper.find('.ph').exists()).toBe(false)
  })

  it.each(['mouseenter', 'focusin'])('swaps in the real content at once on %s', async (evt) => {
    vi.useFakeTimers()
    wrapper = mountIt()
    await wrapper.find('.contents').trigger(evt)
    expect(wrapper.find('.real').exists()).toBe(true)
  })

  it('cancels the pending idle callback if unmounted first', () => {
    vi.useFakeTimers()
    const spy = vi.spyOn(globalThis, 'clearTimeout')
    wrapper = mountIt()
    wrapper.unmount()
    wrapper = null
    expect(spy).toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})
