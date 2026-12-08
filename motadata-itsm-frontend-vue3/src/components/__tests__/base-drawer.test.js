import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoDrawer from '../_base-drawer.vue'

describe('FlotoDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const factory = (props = {}, slots = {}) => shallowMount(FlotoDrawer, { props, slots })

  // Bug 50369: body-mounted pickers inside a drawer only track the drawer's
  // scroll because this directive is on its scroll view.
  it('applies v-floto-popup-scroll to the drawer scroll view', async () => {
    const mounted = vi.fn()
    const wrapper = shallowMount(FlotoDrawer, {
      props: { open: true },
      global: { directives: { 'floto-popup-scroll': { mounted } } },
    })
    await wrapper.vm.$nextTick()

    expect(mounted).toHaveBeenCalled()
  })

  it('does not apply v-floto-popup-scroll when scrolledContent is false', async () => {
    const mounted = vi.fn()
    const wrapper = shallowMount(FlotoDrawer, {
      props: { open: true, scrolledContent: false },
      global: { directives: { 'floto-popup-scroll': { mounted } } },
    })
    await wrapper.vm.$nextTick()

    expect(mounted).not.toHaveBeenCalled()
  })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('open')).toBe(false)
    expect(wrapper.props('scrolledContent')).toBe(true)
  })

  it('show() emits show and update:open with true', async () => {
    const wrapper = factory()
    wrapper.vm.show()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('show')).toBeTruthy()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const updates = wrapper.emitted('update:open')
    expect(updates[updates.length - 1]).toEqual([true])
  })

  it('hide() emits hide and update:open with false', async () => {
    const wrapper = factory({ open: false })
    wrapper.vm.hide()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.emitted('update:open')).toBeTruthy()
    const updates = wrapper.emitted('update:open')
    expect(updates[updates.length - 1]).toEqual([false])
  })

  it('watch syncs internalOpen when open prop changes to true', async () => {
    const wrapper = factory({ open: false })
    await wrapper.setProps({ open: true })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('show')).toBeTruthy()
    expect(wrapper.emitted('update:open')).toBeTruthy()
  })

  it('watch syncs internalOpen when open prop changes to false', async () => {
    const wrapper = factory({ open: true })
    vi.clearAllMocks()
    // Clear emitted events by getting a fresh reference
    await wrapper.setProps({ open: false })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('drawerLoaded becomes true after show()', async () => {
    const wrapper = factory()
    expect(wrapper.vm.drawerLoaded).toBe(false)

    wrapper.vm.show()
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.drawerLoaded).toBe(true)
  })

  it('drawerLoaded becomes true when open prop is set to true', async () => {
    const wrapper = factory({ open: false })
    await wrapper.setProps({ open: true })
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.drawerLoaded).toBe(true)
  })

  it('exposes hide and show methods', () => {
    const wrapper = factory()
    expect(typeof wrapper.vm.hide).toBe('function')
    expect(typeof wrapper.vm.show).toBe('function')
  })

  it('handleHide emits hide after timeout', async () => {
    const wrapper = factory()
    wrapper.vm.handleHide()
    await wrapper.vm.$nextTick()

    // Before timeout, hide should not have been emitted from handleHide
    // (but internalOpen watch may fire)
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('handleShow emits show and sets drawerLoaded after timeout', async () => {
    const wrapper = factory()
    wrapper.vm.handleShow()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('show')).toBeTruthy()

    vi.advanceTimersByTime(0)
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.drawerLoaded).toBe(true)
  })

  describe('padded', () => {
    const body = (wrapper) => wrapper.find('.flex-1.min-h-0.overflow-hidden')

    it('insets the body by default', async () => {
      const wrapper = factory({ open: true })
      await wrapper.vm.$nextTick()
      expect(wrapper.props('padded')).toBe(true)
      expect(body(wrapper).classes()).toContain('p-3')
    })

    it('drops the inset when the body draws its own edge-to-edge chrome', async () => {
      const wrapper = factory({ open: true, padded: false })
      await wrapper.vm.$nextTick()
      expect(body(wrapper).classes()).not.toContain('p-3')
    })
  })

  describe('subtitle slot', () => {
    // MDrawer is auto-stubbed by shallowMount, which drops its named slots.
    const MDrawerStub = { template: '<div><slot name="title" /><slot /></div>' }
    const mountWithTitle = (slots) =>
      shallowMount(FlotoDrawer, { slots, global: { stubs: { MDrawer: MDrawerStub } } })

    it('renders the subtitle below the title when the slot is given', () => {
      const wrapper = mountWithTitle({ title: 'Drawer title', subtitle: 'Drawer subtitle' })
      const subtitle = wrapper.find('small')

      expect(wrapper.find('h5').text()).toBe('Drawer title')
      expect(subtitle.exists()).toBe(true)
      expect(subtitle.text()).toBe('Drawer subtitle')
      expect(subtitle.classes()).toEqual(
        expect.arrayContaining(['mt-1', 'text-ellipsis', 'text-neutral-darker'])
      )
    })

    it('renders no subtitle element when the slot is not given', () => {
      const wrapper = mountWithTitle({ title: 'Drawer title' })

      expect(wrapper.find('h5').text()).toBe('Drawer title')
      expect(wrapper.find('small').exists()).toBe(false)
    })
  })

  it('calls show() on mount when open is true', async () => {
    const wrapper = factory({ open: true })
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('show')).toBeTruthy()
    expect(wrapper.emitted('update:open')).toBeTruthy()
  })
})
