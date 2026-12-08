/**
 * Test type: Component
 * Covers: modules/asset/components/action-menu-items/pending-approval-alert.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/asset/components/action-menu-items/used-by-history-drawer.vue', () => ({
  default: {
    name: 'UsedByHistoryDrawer',
    props: ['show', 'asset', 'moduleName'],
    emits: ['update:show', 'trigger'],
    template: '<div class="stub-UsedByHistoryDrawer" />',
  },
}))

// MPopover's global stub only renders the default slot; trigger/content are
// named, and it declares no props, so `:placement` needs to be tracked here.
const hide = vi.fn()
const MPopoverStub = {
  name: 'MPopover',
  props: ['placement'],
  template: '<div><slot name="trigger" /><slot name="content" /></div>',
  methods: { hide },
}
// Same story for FlotoUserDrawer's `:user-id`.
const FlotoUserDrawerStub = { name: 'FlotoUserDrawer', props: ['userId'], template: '<div />' }

import PendingApprovalAlert from '@/modules/asset/components/action-menu-items/pending-approval-alert.vue'

function mountAlert(props = {}, provide = {}) {
  return mount(PendingApprovalAlert, {
    props: { asset: { id: 1 }, ...props },
    global: {
      stubs: { MPopover: MPopoverStub, FlotoUserDrawer: FlotoUserDrawerStub },
      provide,
    },
  })
}

describe('PendingApprovalAlert', () => {
  it('renders the default warning trigger button when no trigger slot is given', () => {
    const wrapper = mountAlert()
    expect(wrapper.find('#alert-btn').exists()).toBe(true)
  })

  it('renders a custom trigger slot instead of the default button', () => {
    const wrapper = mount(PendingApprovalAlert, {
      props: { asset: { id: 1 } },
      slots: { trigger: '<button class="custom-trigger">Custom</button>' },
      global: { stubs: { MPopover: MPopoverStub } },
    })
    expect(wrapper.find('#alert-btn').exists()).toBe(false)
    expect(wrapper.find('.custom-trigger').exists()).toBe(true)
  })

  it('renders no FlotoUserDrawer entries when items is empty', () => {
    const wrapper = mountAlert({ items: [] })
    expect(wrapper.findAllComponents({ name: 'FlotoUserDrawer' })).toHaveLength(0)
  })

  it('renders one FlotoUserDrawer per pending user id', () => {
    const wrapper = mountAlert({ items: [11, 22] })
    const drawers = wrapper.findAllComponents({ name: 'FlotoUserDrawer' })
    expect(drawers).toHaveLength(2)
    expect(drawers.map((d) => d.props('userId'))).toEqual([11, 22])
  })

  it('opens the history drawer and hides the popover on "used_by_history"', async () => {
    const wrapper = mountAlert()
    const openButton = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.text().includes('used_by_history'))
    await openButton.trigger('click')
    expect(hide).toHaveBeenCalled()
    expect(wrapper.findComponent({ name: 'UsedByHistoryDrawer' }).props('show')).toBe(true)
  })

  it('forwards asset and moduleName to the history drawer', () => {
    const asset = { id: 9 }
    const wrapper = mountAlert({ asset, moduleName: 'asset_hardware' })
    const drawer = wrapper.findComponent({ name: 'UsedByHistoryDrawer' })
    expect(drawer.props('asset')).toEqual(asset)
    expect(drawer.props('moduleName')).toBe('asset_hardware')
  })

  it('syncs showDrawer from the drawer update:show event', async () => {
    const wrapper = mountAlert()
    wrapper.findComponent({ name: 'UsedByHistoryDrawer' }).vm.$emit('update:show', true)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'UsedByHistoryDrawer' }).props('show')).toBe(true)
  })

  it('hides the popover when the drawer emits trigger', () => {
    hide.mockClear()
    const wrapper = mountAlert()
    wrapper.findComponent({ name: 'UsedByHistoryDrawer' }).vm.$emit('trigger')
    expect(hide).toHaveBeenCalled()
  })

  it('places the popover on the left for ltr and the right for rtl', () => {
    const ltr = mountAlert({}, {})
    expect(ltr.findComponent({ name: 'MPopover' }).props('placement')).toBe('bottomLeft')

    const rtl = mountAlert({}, { isRtl: true })
    expect(rtl.findComponent({ name: 'MPopover' }).props('placement')).toBe('bottomRight')
  })
})
