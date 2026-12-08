import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

import DeclineBtn from '../patch-decline-btn.vue'

describe('DeclineBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const SlotRenderStub = {
    template: '<div><slot name="icon" /><slot name="message" /><slot /></div>',
  }

  const mountComponent = (props = {}, renderSlots = false) =>
    shallowMount(DeclineBtn, {
      props,
      global: renderSlots
        ? {
            stubs: {
              FlotoConfirmModal: SlotRenderStub,
              MButton: { template: '<button><slot /></button>' },
              MIcon: { template: '<i />' },
            },
          }
        : undefined,
    })

  // Tint comes from the shared button-* classes, not a solid variant.
  it('renders a tinted default-variant trigger with a times icon', () => {
    const btn = mount(DeclineBtn).find('#decline-btn')
    expect(btn.classes()).toEqual(expect.arrayContaining(['button-action-md', 'button-error']))
    expect(btn.attributes('variant')).toBe('default')
    expect(btn.find('.stub-MIcon').attributes('name')).toBe('times')
    expect(btn.find('.stub-MIcon').attributes('size')).toBe('md')
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleDeclineFn if provided', async () => {
    const handleDeclineFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleDeclineFn })
    await wrapper.vm.handleConfirmAction()
    expect(handleDeclineFn).toHaveBeenCalled()
  })

  it('emits refresh on successful decline', async () => {
    const handleDeclineFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleDeclineFn })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('closes modal when no handleDeclineFn', () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction sets showModal true after 400ms timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('handleConfirmAction runs finally block to reset state after handleDeclineFn', async () => {
    const handleDeclineFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleDeclineFn })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction sets processing true during handleDeclineFn call', async () => {
    let resolvePromise
    const handleDeclineFn = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    const wrapper = mountComponent({ handleDeclineFn })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({})
    await promise
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('renders confirm modal slot content (icon and message)', () => {
    const wrapper = mountComponent({}, true)
    expect(wrapper.html()).toContain('confirm_decline')
  })
})
