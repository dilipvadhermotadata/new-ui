import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Archive from '../archive.vue'

const mountComp = (props = {}) =>
  shallowMount(Archive, {
    props: {
      moduleName: 'task',
      ...props,
    },
  })

describe('Archive action menu item', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is Archive', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('Archive')
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComp({ moduleName: 'task' })
    expect(wrapper.props('moduleName')).toBe('task')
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

  it('sets showModal to true after 400ms delay', async () => {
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

  it('closes modal on confirm when no handleArchiveItems', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('calls handleArchiveItems when provided', async () => {
    const handleArchiveItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleArchiveItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(handleArchiveItems).toHaveBeenCalled()
  })

  it('sets processing to true while handleArchiveItems runs', () => {
    let resolveP
    const handleArchiveItems = vi.fn(
      () =>
        new Promise((res) => {
          resolveP = res
        })
    )
    const wrapper = mountComp({ handleArchiveItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    resolveP()
  })

  it('resets processing to false after handleArchiveItems resolves', async () => {
    const handleArchiveItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleArchiveItems })
    wrapper.vm.$.setupState.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('closes modal after handleArchiveItems resolves', async () => {
    const handleArchiveItems = vi.fn().mockResolvedValue(undefined)
    const wrapper = mountComp({ handleArchiveItems })
    wrapper.vm.$.setupState.showModal = true
    wrapper.vm.$.setupState.handleConfirmAction()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })
})
