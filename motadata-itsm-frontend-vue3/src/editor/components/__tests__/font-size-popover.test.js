import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import FontSizePopover from '../font-size-popover.vue'

vi.mock('../../font-size', () => ({
  DEFAULT_FONT_SIZES: ['12', '14', '16'],
}))

describe('font-size-popover.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}) {
    return mount(FontSizePopover, {
      props: { open: false, position: { x: 0, y: 0 }, ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('sizes computed includes Default as first entry', () => {
    const wrapper = mountComponent()
    const { sizes } = wrapper.vm.$.setupState
    expect(sizes[0]).toEqual({ text: 'Default', key: 'Default' })
  })

  it('sizes computed maps DEFAULT_FONT_SIZES to { text, key } objects', () => {
    const wrapper = mountComponent()
    const { sizes } = wrapper.vm.$.setupState
    expect(sizes).toHaveLength(4)
    expect(sizes[1]).toEqual({ text: '12', key: '12' })
    expect(sizes[2]).toEqual({ text: '14', key: '14' })
    expect(sizes[3]).toEqual({ text: '16', key: '16' })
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

  it('handleSelect emits select with sizeKey', () => {
    const wrapper = mountComponent()
    const { handleSelect } = wrapper.vm.$.setupState
    handleSelect('14')
    expect(wrapper.emitted('select')).toBeTruthy()
    expect(wrapper.emitted('select')[0]).toEqual(['14'])
  })

  it('handleSelect also emits update:open with false to close popover', () => {
    const wrapper = mountComponent({ open: true })
    const { handleSelect } = wrapper.vm.$.setupState
    handleSelect('14')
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

  it('triggerPopover is safe when triggerRef is null', async () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.triggerRef = null
    wrapper.vm.triggerPopover()
    await wrapper.vm.$nextTick()
    // no throw
  })

  it('handleSelect with Default key emits select and closes popover', () => {
    const wrapper = mountComponent({ open: true })
    wrapper.vm.$.setupState.handleSelect('Default')
    expect(wrapper.emitted('select')[0]).toEqual(['Default'])
    const updateOpenEvents = wrapper.emitted('update:open')
    expect(updateOpenEvents[updateOpenEvents.length - 1]).toEqual([false])
  })

  it('accepts getPopupContainer prop', () => {
    const fn = vi.fn()
    const wrapper = mountComponent({ getPopupContainer: fn })
    expect(wrapper.props('getPopupContainer')).toBe(fn)
  })

  it('accepts custom position', () => {
    const wrapper = mountComponent({ position: { x: 10, y: 20 } })
    expect(wrapper.props('position')).toEqual({ x: 10, y: 20 })
  })
  // The menu gained a "Heading" section above the numeric sizes: paragraph and
  // h1-h3 pick a block type, which is a different editor command from a size.
  describe('text style section', () => {
    it('offers paragraph and three heading levels', () => {
      const { textStyles } = mountComponent().vm.$.setupState
      expect(textStyles.map((s) => s.key)).toEqual(['paragraph', 'h1', 'h2', 'h3'])
      expect(textStyles.map((s) => s.level)).toEqual([undefined, 1, 2, 3])
    })

    it('emits the heading level on select-style, not on select', () => {
      const wrapper = mountComponent({ open: true })
      const { handleStyleSelect, textStyles } = wrapper.vm.$.setupState
      handleStyleSelect(textStyles[2])
      expect(wrapper.emitted('select-style')).toEqual([[2]])
      expect(wrapper.emitted('select')).toBeFalsy()
    })

    // Paragraph is "no heading", which the caller distinguishes by a null level.
    it('emits null for paragraph', () => {
      const wrapper = mountComponent({ open: true })
      const { handleStyleSelect, textStyles } = wrapper.vm.$.setupState
      handleStyleSelect(textStyles[0])
      expect(wrapper.emitted('select-style')).toEqual([[null]])
    })

    it('closes after a style is picked', () => {
      const wrapper = mountComponent({ open: true })
      const { handleStyleSelect, textStyles } = wrapper.vm.$.setupState
      handleStyleSelect(textStyles[1])
      expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
    })
  })

  // In fullscreen the toolbar sits at the bottom of the screen, so the caller
  // flips the menu upward rather than letting it run off-screen.
  describe('placement', () => {
    it('opens downward by default', () => {
      const wrapper = mountComponent()
      expect(wrapper.findComponent({ name: 'MPopover' }).attributes('placement')).toBe('bottomLeft')
    })

    it('honours a flipped placement from the caller', () => {
      const wrapper = mountComponent({ placement: 'topLeft' })
      expect(wrapper.findComponent({ name: 'MPopover' }).attributes('placement')).toBe('topLeft')
    })
  })
})
