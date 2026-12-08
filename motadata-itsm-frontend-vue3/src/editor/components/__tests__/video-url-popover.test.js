import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import VideoUrlPopover from '../video-url-popover.vue'

describe('video-url-popover.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}) {
    return mount(VideoUrlPopover, {
      props: { open: false, position: { x: 0, y: 0 }, ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen getter returns props.open', () => {
    const wrapper = mountComponent({ open: true })
    const { isOpen } = wrapper.vm.$.setupState
    expect(isOpen).toBe(true)
  })

  it('isOpen setter emits update:open', async () => {
    const wrapper = mountComponent({ open: false })
    const setup = wrapper.vm.$.setupState
    setup.isOpen = true
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([true])
  })

  it('handleSubmit emits insert with trimmed url when url is set', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    // setupState auto-unwraps refs — assign directly (not .value)
    setup.url = '  https://youtube.com/embed/xyz  '
    setup.handleSubmit()
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('insert')[0]).toEqual(['https://youtube.com/embed/xyz'])
  })

  it('handleSubmit does nothing when url is empty', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    setup.url = ''
    setup.handleSubmit()
    expect(wrapper.emitted('insert')).toBeFalsy()
  })

  it('handleSubmit calls close — emits update:open false and clears url', () => {
    const wrapper = mountComponent({ open: true })
    const setup = wrapper.vm.$.setupState
    setup.url = 'https://youtube.com/embed/xyz'
    setup.handleSubmit()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const updateEvents = wrapper.emitted('update:open')
    expect(updateEvents[updateEvents.length - 1]).toEqual([false])
    expect(setup.url).toBe('')
  })

  it('close emits update:open false', () => {
    const wrapper = mountComponent({ open: true })
    const { close } = wrapper.vm.$.setupState
    close()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0]).toEqual([false])
  })

  it('close resets url to empty string', () => {
    const wrapper = mountComponent()
    const setup = wrapper.vm.$.setupState
    setup.url = 'https://youtube.com/embed/xyz'
    setup.close()
    expect(setup.url).toBe('')
  })

  it('triggerPopover is exposed and callable', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.triggerPopover).toBe('function')
    expect(() => wrapper.vm.triggerPopover()).not.toThrow()
  })

  it('triggerPopover clicks the trigger ref after nextTick', async () => {
    const wrapper = mountComponent()
    const clickSpy = vi.fn()
    wrapper.vm.$.setupState.triggerRef = { click: clickSpy }
    wrapper.vm.triggerPopover()
    await wrapper.vm.$nextTick()
    expect(clickSpy).toHaveBeenCalled()
  })

  it('triggerPopover safe when triggerRef is null', async () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.triggerRef = null
    wrapper.vm.triggerPopover()
    await wrapper.vm.$nextTick()
  })

  it('handlePopoverShow focuses the input ref after nextTick', async () => {
    const wrapper = mountComponent()
    const focusSpy = vi.fn()
    wrapper.vm.$.setupState.inputRef = { focus: focusSpy }
    wrapper.vm.$.setupState.handlePopoverShow()
    await wrapper.vm.$nextTick()
    expect(focusSpy).toHaveBeenCalled()
  })

  it('handlePopoverShow safe when inputRef is null', async () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.inputRef = null
    wrapper.vm.$.setupState.handlePopoverShow()
    await wrapper.vm.$nextTick()
  })

  it('handleSubmit with whitespace-only url does nothing', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.url = '   '
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('insert')).toBeFalsy()
  })

  it('handleSubmit trims url and emits insert', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.url = '  https://youtube.com/embed/abc  '
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('insert')[0]).toEqual(['https://youtube.com/embed/abc'])
  })

  it('accepts getPopupContainer prop', () => {
    const fn = vi.fn()
    const wrapper = mountComponent({ getPopupContainer: fn })
    expect(wrapper.props('getPopupContainer')).toBe(fn)
  })

  it('accepts custom position', () => {
    const wrapper = mountComponent({ position: { x: 30, y: 60 } })
    expect(wrapper.props('position')).toEqual({ x: 30, y: 60 })
  })
})
