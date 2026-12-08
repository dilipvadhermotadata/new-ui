import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/asset-management/views/product-catalog-list.vue', () => ({
  default: { name: 'ProductCatalogList', template: '<div />' },
}))

import ProductCatalogListDrawer from '../product-catalog-list-drawer.vue'

describe('ProductCatalogListDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = () => shallowMount(ProductCatalogListDrawer)

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('trigger sets isDrawerOpen to true after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide sets isDrawerOpen to false after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.handleHide()
    expect(state.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(state.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })
})

// MTooltip's #trigger slot and FlotoDrawer's #title / #actions slots are dropped by the
// global stubs, so the drawer chrome never renders.
describe('ProductCatalogListDrawer — trigger and drawer chrome', () => {
  const hideSpy = vi.fn()

  const stubs = {
    FlotoAnchorLink: {
      name: 'FlotoAnchorLink',
      props: { ariaLabel: { type: String, default: undefined } },
      template: '<a class="anchor"><slot /></a>',
    },
    MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /><slot /></span>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    FlotoDrawer: {
      name: 'FlotoDrawer',
      props: {
        open: { type: Boolean, default: false },
        width: { type: String, default: undefined },
      },
      emits: ['hide'],
      setup: (_, { emit }) => ({
        doHide: () => {
          hideSpy()
          emit('hide')
        },
      }),
      template:
        '<div class="drawer"><slot name="title" /><slot /><slot name="actions" :hide="doHide" /></div>',
    },
    MButton: {
      name: 'MButton',
      props: { variant: { type: String, default: undefined } },
      template: '<button><slot /></button>',
    },
    ProductCatalogList: {
      name: 'ProductCatalogList',
      props: { disabled: { type: Boolean, default: false } },
      template: '<div class="catalog-list" />',
    },
  }

  const mountDrawer = (options = {}) =>
    shallowMount(ProductCatalogListDrawer, { global: { stubs }, ...options })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the default trigger as a labelled info icon with a tooltip', () => {
    const wrapper = mountDrawer()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.props('ariaLabel')).toBe('product_catalog')
    expect(wrapper.find('[data-name="info-circle"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MTooltip' }).text()).toContain('product_catalog')
  })

  it('lets a caller replace the trigger through the default slot', () => {
    const wrapper = mountDrawer({ slots: { default: '<span class="custom">Open catalog</span>' } })
    expect(wrapper.find('.custom').exists()).toBe(true)
    expect(wrapper.find('[data-name="info-circle"]').exists()).toBe(false)
  })

  it('keeps the drawer out of the DOM until it is triggered', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(false)
  })

  it('opens the drawer when the trigger is clicked', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(false)
    vi.advanceTimersByTime(400)
    await nextTick()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('open')).toBe(true)
    expect(drawer.props('width')).toBe('75%')
    vi.useRealTimers()
  })

  it('titles the drawer and shows the catalog list read-only', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.isDrawerOpen = true
    await nextTick()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.text()).toContain('product_catalog')
    expect(wrapper.findComponent({ name: 'ProductCatalogList' }).props('disabled')).toBe(true)
    vi.useRealTimers()
  })

  it('wires the done button to the drawer hide handler', async () => {
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.isDrawerOpen = true
    await nextTick()
    const done = wrapper.find('.drawer button')
    expect(done.text()).toBe('done')
    await done.trigger('click')
    expect(hideSpy).toHaveBeenCalledTimes(1)
  })

  it('closes the drawer after the hide delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    await nextTick()
    await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(state.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(state.isDrawerOpen).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(false)
    vi.useRealTimers()
  })
})
