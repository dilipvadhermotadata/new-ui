import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Close from '../close.vue'

const mountComp = (props = {}) =>
  shallowMount(Close, {
    props: {
      moduleName: 'task',
      ...props,
    },
  })

describe('Close action menu item', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is Close', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('Close')
  })

  it('showModal starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('emits trigger when triggerAction is called', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('sets showModal to true after 400ms delay', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on handleConfirmAction', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes modal when no handleCloseItems prop', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('calls handleCloseItems when provided', () => {
    const handleCloseItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleCloseItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleCloseItems).toHaveBeenCalled()
  })

  it('sets processing to true while handler runs', () => {
    let resolveP
    const handleCloseItems = vi.fn(
      () =>
        new Promise((res) => {
          resolveP = res
        })
    )
    const wrapper = mountComp({ handleCloseItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    resolveP()
  })

  it('resets processing to false after resolve', async () => {
    const handleCloseItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleCloseItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'my-tasks' })
    expect(wrapper.props('moduleName')).toBe('my-tasks')
  })
})
