import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ViewErrorDrawer from '../view-error-drawer.vue'

// Per-test FlotoDrawer override that renders the named slots (title + actions)
// so we can assert against their content. The global stub in setup.js only
// renders the default slot.
const FlotoDrawerWithSlots = {
  name: 'FlotoDrawer',
  props: ['open', 'width'],
  template: `
    <div class="drawer-with-slots">
      <div class="drawer-title"><slot name="title" /></div>
      <div class="drawer-body"><slot /></div>
      <div class="drawer-actions"><slot name="actions" :hide="() => {}" /></div>
    </div>
  `,
}

const mountWithDrawerSlots = (opts = {}) =>
  mount(ViewErrorDrawer, {
    ...opts,
    global: {
      ...(opts.global || {}),
      stubs: {
        ...((opts.global && opts.global.stubs) || {}),
        FlotoDrawer: FlotoDrawerWithSlots,
      },
    },
  })

describe('ViewErrorDrawer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors with default props', () => {
    const wrapper = mount(ViewErrorDrawer)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.stub-FlotoAnchorLink').exists()).toBe(true)
    expect(wrapper.find('.stub-FlotoDrawer').exists()).toBe(true)
  })

  it('renders one <li> per @__@-separated message segment', () => {
    const wrapper = mount(ViewErrorDrawer, {
      props: { message: 'first error@__@second error@__@third error', status: 'failed' },
    })
    const items = wrapper.findAll('li')
    expect(items).toHaveLength(3)
    expect(items[0].text()).toBe('first error')
    expect(items[2].text()).toBe('third error')
  })

  it('opens the drawer 400ms after trigger click', async () => {
    const wrapper = mount(ViewErrorDrawer, { props: { message: 'oops', status: 'failed' } })

    expect(wrapper.vm.isDrawerOpen).toBe(false)
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')

    vi.advanceTimersByTime(399)
    expect(wrapper.vm.isDrawerOpen).toBe(false)

    vi.advanceTimersByTime(1)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('closes the drawer 400ms after handleHide()', async () => {
    const wrapper = mount(ViewErrorDrawer, { props: { message: 'oops', status: 'failed' } })
    wrapper.vm.isDrawerOpen = true

    wrapper.vm.handleHide()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('renders the eye icon in the default slot', () => {
    const wrapper = mount(ViewErrorDrawer)
    const icon = wrapper.find('.stub-MIcon')
    expect(icon.exists()).toBe(true)
  })

  it('honors a custom default slot', () => {
    const wrapper = mount(ViewErrorDrawer, {
      slots: { default: '<span class="custom-trigger">click me</span>' },
    })
    expect(wrapper.find('.custom-trigger').exists()).toBe(true)
  })

  it('title shows the "error" key when status is failed', () => {
    const wrapper = mountWithDrawerSlots({
      props: { message: 'oops', status: 'failed' },
    })
    expect(wrapper.find('.drawer-title').text()).toBe('error')
  })

  it('title shows the "success" key when status is anything other than failed', () => {
    const wrapper = mountWithDrawerSlots({
      props: { message: 'all good', status: 'success' },
    })
    expect(wrapper.find('.drawer-title').text()).toBe('success')
  })

  it('renders a single empty li when message is the default empty string', () => {
    const wrapper = mount(ViewErrorDrawer)
    const items = wrapper.findAll('li')
    expect(items).toHaveLength(1)
    expect(items[0].text()).toBe('')
  })

  it('renders a single li when message has no separator', () => {
    const wrapper = mount(ViewErrorDrawer, {
      props: { message: 'one only', status: 'failed' },
    })
    const items = wrapper.findAll('li')
    expect(items).toHaveLength(1)
    expect(items[0].text()).toBe('one only')
  })

  it('renders the cancel button in the actions slot', () => {
    const wrapper = mountWithDrawerSlots({
      props: { message: 'x', status: 'failed' },
    })
    expect(wrapper.find('.drawer-actions').text()).toContain('cancel')
  })

  it('uses defaults when no props are provided', () => {
    const wrapper = mountWithDrawerSlots()
    expect(wrapper.props('message')).toBe('')
    expect(wrapper.props('status')).toBeUndefined()
    // status !== 'failed', so the title falls through to the success branch
    expect(wrapper.find('.drawer-title').text()).toBe('success')
  })

  it('multiple trigger clicks remain idempotent — drawer stays open after the first 400ms tick', async () => {
    const wrapper = mount(ViewErrorDrawer, { props: { message: 'x', status: 'failed' } })

    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')

    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })
})
