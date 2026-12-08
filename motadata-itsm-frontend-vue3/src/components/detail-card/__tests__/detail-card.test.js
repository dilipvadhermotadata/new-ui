/**
 * Test type: Component
 * Covers: components/detail-card/detail-card.vue — collapsible vs flat chrome,
 * header/header-extra/header-actions/meta/footer slots, and the open-state emit.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import DetailCard from '../detail-card.vue'

// The shared setup.js stubs for MCollapse and MTooltip only forward the default
// slot, not #header/#extra/#trigger — override locally so both branches are
// inspectable.
const stubs = {
  MTooltip: {
    name: 'MTooltip',
    template:
      '<div class="stub-MTooltip"><slot name="trigger" /><span class="tip"><slot /></span></div>',
  },
  MCollapse: {
    name: 'MCollapse',
    props: ['activeKey'],
    emits: ['change'],
    template: '<div class="stub-MCollapse"><slot /></div>',
  },
  MCollapsePanel: {
    name: 'MCollapsePanel',
    template:
      '<div class="stub-MCollapsePanel"><div class="panel-header"><slot name="header" /></div><div class="panel-extra"><slot name="extra" /></div><div class="panel-body"><slot /></div></div>',
  },
}

describe('DetailCard', () => {
  it('renders the default header via DetailCardHeader when title is given', () => {
    const w = mount(DetailCard, { props: { title: 'Task A' }, global: { stubs } })
    expect(w.find('.detail-card__head').exists()).toBe(true)
    expect(w.text()).toContain('Task A')
  })

  it('omits the header block entirely when there is nothing to show', () => {
    const w = mount(DetailCard, { global: { stubs } })
    expect(w.find('.detail-card__head').exists()).toBe(false)
  })

  it('lets a header slot override the default DetailCardHeader', () => {
    const w = mount(DetailCard, {
      props: { title: 'Task A' },
      global: { stubs },
      slots: { header: '<span class="custom-header">Custom</span>' },
    })
    expect(w.find('.custom-header').exists()).toBe(true)
    expect(w.text()).not.toContain('Task A')
  })

  it('renders header-actions only when the slot is provided', () => {
    const without = mount(DetailCard, { props: { title: 'x' }, global: { stubs } })
    expect(without.find('.detail-card__actions').exists()).toBe(false)

    const withActions = mount(DetailCard, {
      props: { title: 'x' },
      global: { stubs },
      slots: { 'header-actions': '<button class="my-action" />' },
    })
    expect(withActions.find('.detail-card__actions .my-action').exists()).toBe(true)
  })

  it('renders meta and footer slots only when provided', () => {
    const bare = mount(DetailCard, { global: { stubs } })
    expect(bare.find('.detail-card__meta').exists()).toBe(false)
    expect(bare.find('.detail-card__footer').exists()).toBe(false)

    const full = mount(DetailCard, {
      global: { stubs },
      slots: { meta: '<span class="my-meta" />', footer: '<span class="my-footer" />' },
    })
    expect(full.find('.detail-card__meta .my-meta').exists()).toBe(true)
    expect(full.find('.detail-card__footer .my-footer').exists()).toBe(true)
  })

  // The prototype's banded content card (Purchase Details): icon badge in a
  // header strip, the body in its own padded box, the footer as a tinted band.
  it('renders the section variant as band + body + footer', () => {
    const wrapper = mount(DetailCard, {
      global: { stubs },
      props: { variant: 'section', icon: 'shopping-cart', title: 'Items' },
      slots: {
        default: '<span class="my-body" />',
        footer: '<span class="my-footer" />',
        'header-actions': '<span class="my-pill" />',
      },
    })
    expect(wrapper.find('.detail-card').classes()).toContain('detail-card--section')
    expect(wrapper.find('.detail-card__band .icon-tile').exists()).toBe(true)
    expect(wrapper.find('.detail-card__band .dc-head__title').text()).toBe('Items')
    // The title is truncated, so the full text repeats in an MTooltip rather than
    // a native `title` attribute.
    expect(wrapper.find('.detail-card__band .stub-MTooltip .tip').text()).toBe('Items')
    expect(wrapper.find('.detail-card__band .my-pill').exists()).toBe(true)
    expect(wrapper.find('.detail-card__body.p-5 .my-body').exists()).toBe(true)
    expect(wrapper.find('.detail-card__foot .my-footer').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DetailCardHeader' }).exists()).toBe(false)
  })

  // The same opt-out OverviewLayout and AnalyticsCard have: no wash, no hairline.
  it('marks the band plain when a section card is not banded', () => {
    const band = (props) =>
      mount(DetailCard, {
        global: { stubs },
        props: { variant: 'section', title: 'x', ...props },
      }).find('.detail-card__band')
    expect(band({}).classes()).not.toContain('is-plain')
    expect(band({ banded: false }).classes()).toContain('is-plain')
  })

  it('drops the body inset on an unpadded section card', () => {
    const wrapper = mount(DetailCard, {
      global: { stubs },
      props: { variant: 'section', title: 'Items', padded: false },
    })
    expect(wrapper.find('.detail-card__body').classes()).not.toContain('p-5')
    expect(wrapper.find('.detail-card__foot').exists()).toBe(false)
  })

  it('renders through MCollapse when collapsible, with header-extra in the #extra slot', () => {
    const w = mount(DetailCard, {
      props: { collapsible: true, title: 'x' },
      global: { stubs },
      slots: { 'header-extra': '<span class="my-extra" />' },
    })
    expect(w.findComponent({ name: 'MCollapse' }).exists()).toBe(true)
    expect(w.find('.panel-extra .my-extra').exists()).toBe(true)
  })

  it('starts open by default and closed when defaultOpen is false', () => {
    const open = mount(DetailCard, {
      props: { collapsible: true, title: 'x' },
      global: { stubs },
    })
    expect(open.findComponent({ name: 'MCollapse' }).props('activeKey')).toEqual(['panel'])

    const closed = mount(DetailCard, {
      props: { collapsible: true, title: 'x', defaultOpen: false },
      global: { stubs },
    })
    expect(closed.findComponent({ name: 'MCollapse' }).props('activeKey')).toEqual([])
  })

  it('emits update:open with the new state on toggle, normalizing a bare key', async () => {
    const w = mount(DetailCard, {
      props: { collapsible: true, title: 'x', defaultOpen: false },
      global: { stubs },
    })
    await w.findComponent({ name: 'MCollapse' }).vm.$emit('change', 'panel')
    expect(w.emitted('update:open')[0]).toEqual([true])

    await w.findComponent({ name: 'MCollapse' }).vm.$emit('change', null)
    expect(w.emitted('update:open')[1]).toEqual([false])
  })

  it('exposes isOpen and an open() method', async () => {
    const w = mount(DetailCard, {
      props: { collapsible: true, title: 'x', defaultOpen: false },
      global: { stubs },
    })
    expect(w.vm.isOpen).toBe(false)
    w.vm.open()
    await w.vm.$nextTick()
    expect(w.vm.isOpen).toBe(true)
  })
})
