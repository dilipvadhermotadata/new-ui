import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

import ApproveBtn from '../patch-approve-btn.vue'

describe('ApproveBtn', () => {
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
    shallowMount(ApproveBtn, {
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
  it('renders a tinted default-variant trigger with a check icon', () => {
    const btn = mount(ApproveBtn).find('#approve-btn')
    expect(btn.classes()).toEqual(expect.arrayContaining(['button-action-md', 'button-success']))
    expect(btn.attributes('variant')).toBe('default')
    expect(btn.find('.stub-MIcon').attributes('name')).toBe('check')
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

  it('handleConfirmAction calls handleApproveFn if provided', async () => {
    const handleApproveFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleApproveFn })
    await wrapper.vm.handleConfirmAction()
    expect(handleApproveFn).toHaveBeenCalled()
  })

  it('emits refresh on successful approve', async () => {
    const handleApproveFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleApproveFn })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('closes modal when no handleApproveFn', () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('resets processing after completion', async () => {
    const handleApproveFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleApproveFn })
    await wrapper.vm.handleConfirmAction()
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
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

  it('handleConfirmAction runs finally block to reset state after handleApproveFn', async () => {
    const handleApproveFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({ handleApproveFn })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction sets processing true during handleApproveFn call', async () => {
    let resolvePromise
    const handleApproveFn = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    const wrapper = mountComponent({ handleApproveFn })
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({})
    await promise
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('renders confirm modal slot content (icon and message)', () => {
    const wrapper = mountComponent({}, true)
    expect(wrapper.html()).toContain('confirm_approve')
  })
})
