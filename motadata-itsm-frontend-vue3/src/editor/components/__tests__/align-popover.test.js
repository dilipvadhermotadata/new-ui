import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import AlignPopover from '../align-popover.vue'

// The global M stubs render only the default slot, which would swallow both of
// this component's named slots.
const MPopover = {
  name: 'MPopover',
  props: ['open', 'placement', 'getPopupContainer'],
  template: '<div class="stub-popover"><slot name="trigger" /><slot name="content" /></div>',
}
const MMenu = { name: 'MMenu', template: '<div><slot /></div>' }
const MMenuItem = { name: 'MMenuItem', template: '<div class="menu-item"><slot /></div>' }

const mountPopover = (props = {}) =>
  mount(AlignPopover, {
    props: { open: false, position: { x: 0, y: 0 }, ...props },
    global: { stubs: { MPopover, MMenu, MMenuItem } },
  })

describe('align-popover.vue', () => {
  it('offers the four alignments in toolbar order', () => {
    const items = mountPopover().findAll('.menu-item')
    expect(items.map((i) => i.text())).toEqual([
      'align_left',
      'align_center',
      'align_right',
      'align_justify',
    ])
  })

  it('emits the picked alignment key', async () => {
    const wrapper = mountPopover({ open: true })
    await wrapper.findAll('.menu-item')[2].trigger('click')
    expect(wrapper.emitted('select')).toEqual([['right']])
  })

  it('closes itself after a pick, so the menu does not linger over the caret', async () => {
    const wrapper = mountPopover({ open: true })
    await wrapper.findAll('.menu-item')[0].trigger('click')
    expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
  })

  it('mirrors the open prop back through v-model', async () => {
    const wrapper = mountPopover({ open: true })
    expect(wrapper.findComponent(MPopover).props('open')).toBe(true)
    wrapper.vm.$.setupState.isOpen = false
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
  })

  // The menu anchors to a 1px point rather than the real button, so the caller
  // owns both the coordinates and the flip decision.
  it('parks the invisible trigger at the caller-supplied point', () => {
    const wrapper = mountPopover({ position: { x: 120, y: 48 } })
    const style = wrapper.find('.stub-popover > div').attributes('style')
    expect(style).toContain('left: 120px')
    expect(style).toContain('top: 48px')
  })

  it('opens downward by default and upward when the caller flips it', () => {
    expect(mountPopover().findComponent(MPopover).props('placement')).toBe('bottomLeft')
    expect(mountPopover({ placement: 'topLeft' }).findComponent(MPopover).props('placement')).toBe(
      'topLeft'
    )
  })

  it('passes the popup container through, so the menu follows fullscreen and scroll', () => {
    const getPopupContainer = vi.fn()
    const wrapper = mountPopover({ getPopupContainer })
    expect(wrapper.findComponent(MPopover).props('getPopupContainer')).toBe(getPopupContainer)
  })

  it('exposes triggerPopover, which clicks the hidden trigger', async () => {
    const wrapper = mountPopover()
    const click = vi.fn()
    wrapper.vm.$.setupState.triggerRef = { click }
    wrapper.vm.triggerPopover()
    await wrapper.vm.$nextTick()
    expect(click).toHaveBeenCalled()
  })

  it('survives triggerPopover before the trigger is mounted', async () => {
    const wrapper = mountPopover()
    wrapper.vm.$.setupState.triggerRef = null
    expect(() => wrapper.vm.triggerPopover()).not.toThrow()
    await wrapper.vm.$nextTick()
  })
})
