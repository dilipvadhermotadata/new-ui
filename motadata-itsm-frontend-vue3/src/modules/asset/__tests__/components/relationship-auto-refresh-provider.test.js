import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import RelationshipAutoRefreshProvider from '../../components/relationship/relationship-auto-refresh-provider.vue'

describe('RelationshipAutoRefreshProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const createWrapper = (props = {}) =>
    shallowMount(RelationshipAutoRefreshProvider, {
      props: {
        interval: 0,
        disabled: false,
        ...props,
      },
      slots: {
        default: '<div class="slot-child">Content</div>',
      },
    })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(RelationshipAutoRefreshProvider.name).toBe('AutoRefreshProvider')
  })

  it('renders slot content', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.slot-child').exists()).toBe(true)
  })

  it('emits timer-count-change with 0 when interval is 0', () => {
    const wrapper = createWrapper({ interval: 0 })
    expect(wrapper.emitted('timer-count-change')).toBeTruthy()
    expect(wrapper.emitted('timer-count-change')[0]).toEqual([0])
  })

  it('emits timer-count-change with 0 when disabled is true', () => {
    const wrapper = createWrapper({ interval: 5, disabled: true })
    const emitted = wrapper.emitted('timer-count-change')
    expect(emitted).toBeTruthy()
    // When disabled, should emit 0
    const lastCall = emitted[emitted.length - 1]
    expect(lastCall).toEqual([0])
  })

  it('timerCounter returns null when interval is 0', () => {
    const wrapper = createWrapper({ interval: 0 })
    const state = wrapper.vm.$.setupState
    expect(state.timerCounter).toBeNull()
  })

  it('timerCounter returns correct ms when interval > 0', () => {
    const wrapper = createWrapper({ interval: 2 })
    const state = wrapper.vm.$.setupState
    expect(state.timerCounter).toBe(2 * 60 * 1000)
  })

  it('emits timer-count-change with timerCounter value when interval > 0 and not disabled', () => {
    const wrapper = createWrapper({ interval: 1, disabled: false })
    const emitted = wrapper.emitted('timer-count-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual([1 * 60 * 1000])
  })

  it('emits refresh after the interval elapses', () => {
    const wrapper = createWrapper({ interval: 1, disabled: false })
    vi.advanceTimersByTime(1 * 60 * 1000)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('does NOT emit refresh when disabled', () => {
    const wrapper = createWrapper({ interval: 1, disabled: true })
    vi.advanceTimersByTime(1 * 60 * 1000)
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })

  it('unmounts without errors (clears timer on beforeUnmount)', () => {
    const wrapper = createWrapper({ interval: 1 })
    expect(() => wrapper.unmount()).not.toThrow()
  })

  it('timer is cleared when disabled changes to true', async () => {
    const wrapper = createWrapper({ interval: 1, disabled: false })
    await wrapper.setProps({ disabled: true })
    vi.advanceTimersByTime(1 * 60 * 1000)
    // After disabling, no new refresh emits should be triggered
    const refreshCount = (wrapper.emitted('refresh') || []).length
    vi.advanceTimersByTime(1 * 60 * 1000)
    expect((wrapper.emitted('refresh') || []).length).toBe(refreshCount)
  })
})
