import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Restore from '../restore.vue'

const mountComp = (props = {}) =>
  shallowMount(Restore, {
    props: {
      moduleName: 'task',
      ...props,
    },
  })

describe('Restore action menu item', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is Restore', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('Restore')
  })

  it('showModal starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('processing starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('emits trigger when triggerAction called', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('shows modal after 400ms', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    wrapper.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on handleConfirmAction', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes modal when no handleRestoreItems', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('calls handleRestoreItems when provided', () => {
    const handleRestoreItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleRestoreItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleRestoreItems).toHaveBeenCalled()
  })

  it('sets processing true while handler runs', () => {
    let resolveP
    const handleRestoreItems = vi.fn(
      () =>
        new Promise((res) => {
          resolveP = res
        })
    )
    const wrapper = mountComp({ handleRestoreItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    resolveP()
  })

  it('resets processing after resolve', async () => {
    const handleRestoreItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleRestoreItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('closes modal after resolve', async () => {
    const handleRestoreItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleRestoreItems })
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'request' })
    expect(wrapper.props('moduleName')).toBe('request')
  })
})
