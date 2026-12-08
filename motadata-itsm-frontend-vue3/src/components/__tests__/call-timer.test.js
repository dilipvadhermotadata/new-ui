import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import CallTimer from '@components/call-timer.vue'

describe('CallTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = mount(CallTimer)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays formatted time with leading zeros', () => {
    const wrapper = mount(CallTimer)
    expect(wrapper.find('.timer').text()).toBe('00:00:00')
  })

  it('increments time every second by default', async () => {
    const wrapper = mount(CallTimer)
    vi.advanceTimersByTime(3000)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.timer').text()).toBe('00:00:03')
  })

  it('decrements time when type is decrement', async () => {
    const wrapper = mount(CallTimer, {
      props: { startTime: 5000, type: 'decrement' },
    })
    // startTime 5000 ms = 5 seconds
    vi.advanceTimersByTime(2000)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.timer').text()).toBe('00:00:03')
  })

  it('emits time-up when decrement reaches 0', async () => {
    const wrapper = mount(CallTimer, {
      props: { startTime: 2000, type: 'decrement' },
    })
    // startTime 2000 ms = 2 seconds
    vi.advanceTimersByTime(3000)
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('time-up')).toBeTruthy()
  })

  it('parses string startTime (HH:MM:SS format)', () => {
    const wrapper = mount(CallTimer, {
      props: { startTime: '01:30:45' },
    })
    expect(wrapper.find('.timer').text()).toBe('01:30:45')
  })

  it('parses numeric startTime (milliseconds)', () => {
    const wrapper = mount(CallTimer, {
      props: { startTime: 90000 }, // 90 seconds
    })
    expect(wrapper.find('.timer').text()).toBe('00:01:30')
  })

  it('formats hours correctly', async () => {
    const wrapper = mount(CallTimer, {
      props: { startTime: 3661000 }, // 1h 1m 1s
    })
    expect(wrapper.find('.timer').text()).toBe('01:01:01')
  })

  it('clears interval on unmount', () => {
    const clearSpy = vi.spyOn(global, 'clearInterval')
    const wrapper = mount(CallTimer)
    wrapper.unmount()
    expect(clearSpy).toHaveBeenCalled()
  })

  it('stops timer after time-up in decrement mode', async () => {
    const wrapper = mount(CallTimer, {
      props: { startTime: 1000, type: 'decrement' },
    })
    vi.advanceTimersByTime(2000)
    await wrapper.vm.$nextTick()

    // Timer should have stopped, time should be 0
    expect(wrapper.find('.timer').text()).toBe('00:00:00')
  })
})
