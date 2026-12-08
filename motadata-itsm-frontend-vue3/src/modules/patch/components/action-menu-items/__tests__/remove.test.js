import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/emitter', () => ({ default: { $on: vi.fn(), $off: vi.fn() } }))

import RemoveAction from '../remove.vue'
import Bus from '@utils/emitter'

describe('RemoveAction', () => {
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

  const mountComponent = (props = {}, renderSlots = false) => shallowMount(RemoveAction, {
    props: { moduleName: 'patch', ...props },
    global: renderSlots ? {
      stubs: {
        FlotoConfirmModal: SlotRenderStub,
        FlotoAnchorLink: { template: '<div><slot /></div>' },
        MIcon: { template: '<i />' },
      },
    } : undefined,
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction emits done and closes modal', () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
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

  it('registers Bus.$on handler when bindShortcut is true', () => {
    const wrapper = mountComponent({ bindShortcut: true })
    expect(Bus.$on).toHaveBeenCalledWith('remove', expect.any(Function))
  })

  it('unregisters Bus.$off handler when component with bindShortcut is unmounted', () => {
    const wrapper = mountComponent({ bindShortcut: true })
    wrapper.unmount()
    expect(Bus.$off).toHaveBeenCalledWith('remove', expect.any(Function))
  })

  it('does not register Bus.$on when bindShortcut is false', () => {
    const wrapper = mountComponent({ bindShortcut: false })
    expect(Bus.$on).not.toHaveBeenCalled()
  })

  it('renders confirm modal slot content (icon and message)', () => {
    const wrapper = mountComponent({}, true)
    expect(wrapper.html()).toContain('confirm_remove_item')
    expect(wrapper.html()).toContain('remove_computer_from_endpoint_scope')
  })

  it('Bus remove handler calls triggerAction', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent({ bindShortcut: true })
    const handler = Bus.$on.mock.calls.find(c => c[0] === 'remove')[1]
    handler()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })
})
