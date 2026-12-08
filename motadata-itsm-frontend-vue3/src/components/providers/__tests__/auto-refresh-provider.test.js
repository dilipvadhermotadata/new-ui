import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockAutoRefreshIntervalTime = vi.fn()
const mockBusEmit = vi.fn()

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    autoRefreshIntervalTime: mockAutoRefreshIntervalTime,
  }),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: (...args) => mockBusEmit(...args) },
}))

import AutoRefreshProvider from '../auto-refresh-provider.vue'

describe('AutoRefreshProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockAutoRefreshIntervalTime.mockReturnValue(0)
  })

  afterEach(() => vi.useRealTimers())

  it('renders without errors', () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('autoRefreshInterval uses prop interval when provided', () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 5 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.autoRefreshInterval).toBe(5)
  })

  it('autoRefreshInterval uses preference store when interval is null', () => {
    mockAutoRefreshIntervalTime.mockReturnValue(3)
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: null },
    })
    const state = wrapper.vm.$.setupState
    expect(state.autoRefreshInterval).toBe(3)
  })

  it('timerCounter is 0 when autoRefreshInterval is 0', () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 0 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timerCounter).toBe(0)
  })

  it('timerCounter converts minutes to milliseconds', () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 2 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timerCounter).toBe(2 * 60 * 1000)
  })

  it('emits timer-count-change 0 when interval is 0', () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 0 },
    })
    expect(wrapper.emitted('timer-count-change')).toBeTruthy()
    expect(wrapper.emitted('timer-count-change')[0][0]).toBe(0)
  })

  it('emits refresh and bus event after interval fires', async () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 1 },
    })
    vi.advanceTimersByTime(1 * 60 * 1000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(mockBusEmit).toHaveBeenCalledWith('app:request:list:refresh')
  })

  it('clears timer on unmount', () => {
    const clearSpy = vi.spyOn(global, 'clearInterval')
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 1 },
    })
    wrapper.unmount()
    expect(clearSpy).toHaveBeenCalled()
    clearSpy.mockRestore()
  })

  it('removeTimer when disabled prop becomes true', async () => {
    const wrapper = mount(AutoRefreshProvider, {
      props: { moduleName: 'request', interval: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timer).not.toBeNull()
    await wrapper.setProps({ disabled: true })
    expect(state.timer).toBeNull()
    expect(wrapper.emitted('timer-count-change')).toBeTruthy()
    const lastEmit = wrapper.emitted('timer-count-change').at(-1)[0]
    expect(lastEmit).toBe(0)
  })
})
