import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import FontFamilyPopover from '../font-family-popover.vue'

vi.mock('../../font-family', () => ({
  DEFAULT_FONT_FAMILY: [{ name: 'Roboto', value: '"Roboto Condensed"' }],
}))

describe('font-family-popover.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}) {
    return mount(FontFamilyPopover, {
      props: { open: false, position: { x: 0, y: 0 }, ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('fonts computed includes Default as first entry', () => {
    const wrapper = mountComponent()
    const { fonts } = wrapper.vm.$.setupState
    expect(fonts[0]).toEqual({ text: 'Default', key: 'Default' })
  })

  it('fonts computed maps DEFAULT_FONT_FAMILY entries', () => {
    const wrapper = mountComponent()
    const { fonts } = wrapper.vm.$.setupState
    expect(fonts).toHaveLength(2)
    expect(fonts[1]).toEqual({ text: 'Roboto', key: '"Roboto Condensed"' })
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

  it('handleSelect emits select with fontKey', () => {
    const wrapper = mountComponent()
    const { handleSelect } = wrapper.vm.$.setupState
    handleSelect('"Roboto Condensed"')
    expect(wrapper.emitted('select')).toBeTruthy()
    expect(wrapper.emitted('select')[0]).toEqual(['"Roboto Condensed"'])
  })

  it('handleSelect also emits update:open with false to close popover', () => {
    const wrapper = mountComponent({ open: true })
    const { handleSelect } = wrapper.vm.$.setupState
    handleSelect('"Roboto Condensed"')
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const updateOpenEvents = wrapper.emitted('update:open')
    expect(updateOpenEvents[updateOpenEvents.length - 1]).toEqual([false])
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

  it('triggerPopover is a safe no-op when triggerRef is null', async () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.triggerRef = null
    wrapper.vm.triggerPopover()
    await wrapper.vm.$nextTick()
    // No throw expected
  })

  it('accepts getPopupContainer prop', () => {
    const fn = vi.fn()
    const wrapper = mountComponent({ getPopupContainer: fn })
    expect(wrapper.props('getPopupContainer')).toBe(fn)
  })

  it('accepts custom position', () => {
    const wrapper = mountComponent({ position: { x: 42, y: 84 } })
    expect(wrapper.props('position')).toEqual({ x: 42, y: 84 })
  })

  it('fonts state exposes Default + mapped fonts', () => {
    const wrapper = mountComponent()
    const fonts = wrapper.vm.$.setupState.fonts
    expect(fonts.map((f) => f.text)).toEqual(['Default', 'Roboto'])
  })

  it('handleSelect with Default key still emits select', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSelect('Default')
    expect(wrapper.emitted('select')[0]).toEqual(['Default'])
  })
})
