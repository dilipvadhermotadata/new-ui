import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

import StartStopSoftwareMeterBtn from '../../components/software-meter-tab/start-stop-software-meter-btn.vue'

describe('StartStopSoftwareMeterBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(StartStopSoftwareMeterBtn, {
      props: { ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MButton', () => {
    const wrapper = wrap()
    const btn = wrapper.findComponent({ name: 'MButton' })
    expect(btn.exists()).toBe(true)
  })

  it('defaults isRunning to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('isRunning')).toBe(false)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('shows start text when not running', () => {
    const wrapper = wrap({ isRunning: false })
    expect(wrapper.text()).toContain('start')
  })

  it('shows stop text when running', () => {
    const wrapper = wrap({ isRunning: true })
    expect(wrapper.text()).toContain('stop')
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = wrap()
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('emits trigger on click when not disabled', async () => {
    vi.useFakeTimers()
    const wrapper = wrap({ disabled: false })
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('does not emit trigger on click when disabled', async () => {
    const wrapper = wrap({ disabled: true })
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toBeFalsy()
  })

  // ── Function coverage tests ──

  it('triggerAction sets showModal after timeout when not disabled', () => {
    vi.useFakeTimers()
    const wrapper = wrap({ disabled: false })
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(state.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(state.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('triggerAction does nothing when disabled', () => {
    vi.useFakeTimers()
    const wrapper = wrap({ disabled: true })
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    vi.advanceTimersByTime(400)
    expect(state.showModal).toBe(false)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done and closes modal when no handleAction prop', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(state.showModal).toBe(false)
    expect(state.processing).toBe(false)
  })

  it('handleConfirmAction calls handleAction prop and resolves', async () => {
    const handleAction = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ handleAction })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(state.processing).toBe(true)
    await handleAction()
    await vi.waitFor(() => {
      expect(state.showModal).toBe(false)
      expect(state.processing).toBe(false)
    })
  })

  // ── Additional function coverage tests ──

  it('handleConfirmAction handles handleAction that resolves immediately', async () => {
    const handleAction = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ handleAction })
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.processing = false
    state.handleConfirmAction()
    expect(state.processing).toBe(true)
    await vi.waitFor(() => {
      expect(state.showModal).toBe(false)
      expect(state.processing).toBe(false)
    })
  })

  it('triggerAction emits trigger event before timeout', () => {
    vi.useFakeTimers()
    const wrapper = wrap({ disabled: false })
    const state = wrapper.vm.$.setupState
    state.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })
})

describe('StartStopSoftwareMeterBtn - cancel handler', () => {
  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    const wrapper = shallowMount(StartStopSoftwareMeterBtn, {
      props: {},
    })
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// v-model:open wiring — FlotoConfirmModal owns the open state via update:open.
// ---------------------------------------------------------------------------
describe('StartStopSoftwareMeterBtn — v-model:open binding', () => {
  const wrap = (overrides = {}) =>
    shallowMount(StartStopSoftwareMeterBtn, { props: { ...overrides } })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('passes showModal down to FlotoConfirmModal as open', () => {
    const w = wrap()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('false')
  })

  it('updates showModal when FlotoConfirmModal emits update:open', async () => {
    const w = wrap()
    await w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('update:open', true)
    expect(w.vm.$.setupState.showModal).toBe(true)
  })

  it('reflects the reopened state back onto FlotoConfirmModal', async () => {
    const w = wrap()
    await w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('update:open', true)
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).attributes('open')).toBe('true')
  })

  it('closes the modal when FlotoConfirmModal emits cancel', async () => {
    const w = wrap()
    await w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('update:open', true)
    await w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
    expect(w.vm.$.setupState.showModal).toBe(false)
  })

  it('emits done and closes the modal when FlotoConfirmModal emits confirm', async () => {
    const w = wrap()
    await w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('update:open', true)
    await w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    expect(w.emitted('done')).toHaveLength(1)
    expect(w.vm.$.setupState.showModal).toBe(false)
  })

  it('does not open the modal when the button is disabled', () => {
    vi.useFakeTimers()
    const w = wrap({ disabled: true })
    w.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(400)
    expect(w.emitted('trigger')).toBeUndefined()
    expect(w.vm.$.setupState.showModal).toBe(false)
    vi.useRealTimers()
  })
})
