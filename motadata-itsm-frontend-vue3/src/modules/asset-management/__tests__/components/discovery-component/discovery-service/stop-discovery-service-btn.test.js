import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import StopDiscoveryServiceBtn from '../../../../components/discovery-component/discovery-service/stop-discovery-service-btn.vue'

const mountIt = (props = {}) =>
  shallowMount(StopDiscoveryServiceBtn, {
    props: { message: 'asset_scan_process', ...props },
    global: { plugins: [createPinia()] },
  })

describe('StopDiscoveryServiceBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach?.(() => vi.useRealTimers())

  it('renders the stop button', () => {
    const wrapper = mountIt()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes showModal as false', () => {
    expect(mountIt().vm.showModal).toBe(false)
  })

  it('initializes processing as false', () => {
    expect(mountIt().vm.processing).toBe(false)
  })

  it('triggerAction is no-op when disabled', () => {
    const wrapper = mountIt({ disabled: true })
    wrapper.vm.triggerAction()
    vi.runAllTimers()
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.emitted('trigger')).toBeUndefined()
  })

  it('triggerAction emits "trigger" and opens modal after 400ms when enabled', () => {
    const wrapper = mountIt({ disabled: false })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('handleConfirmAction emits "done" and calls handleStopDiscoveryService', async () => {
    const handler = vi.fn(() => Promise.resolve())
    const wrapper = mountIt({ handleStopDiscoveryService: handler })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(handler).toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(true)
    await vi.runAllTimersAsync()
    await Promise.resolve()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction without handler resets processing/modal immediately', () => {
    const wrapper = mountIt()
    wrapper.vm.showModal = true
    wrapper.vm.processing = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('exposes the disabled prop default of false', () => {
    expect(StopDiscoveryServiceBtn.props.disabled.default).toBe(false)
  })
})
