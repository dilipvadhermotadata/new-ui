import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SidebarCard from '@/modules/ticket/components/detail/sidebar-v2/sidebar-card.vue'
import MCollapse from '@ui/components/Collapse/Collapse.vue'
import MCollapsePanel from '@ui/components/Collapse/CollapsePanel.vue'
import MIcon from '@ui/components/Icon/Icon.vue'

// This suite deliberately unstubs MCollapse/MCollapsePanel (globally stubbed
// by default in src/tests/setup.js) — a stubbed collapse can't prove
// click-to-toggle actually works. This exact gap already hid a real bug once
// this session (the `panelKey` prop collision), so every new component built
// on MCollapse gets a real mount test before anything else depends on it.
//
// Mapped to the real components rather than `false`: `false` only unstubs for
// the component being mounted, not for a nested one. SidebarCard now renders
// its collapse through DetailCard, and there `false` left MCollapse resolving
// to an empty `{ name: 'MCollapse' }` with no render function.
const globalStubs = {
  MCollapse,
  MCollapsePanel,
  MTooltip: {
    name: 'MTooltip',
    props: ['disabled', 'placement'],
    template: '<div><slot name="trigger" /><span class="tooltip-content"><slot /></span></div>',
  },
}

function realMount(component, options = {}) {
  return mount(component, {
    ...options,
    global: {
      ...options.global,
      stubs: { ...globalStubs, ...(options.global?.stubs || {}) },
      components: { MCollapse, MCollapsePanel, MIcon, ...(options.global?.components || {}) },
    },
  })
}

describe('SidebarCard', () => {
  it('renders the default icon/title/count header and body content', () => {
    const wrapper = realMount(SidebarCard, {
      props: { icon: 'clock', title: 'Work Tracker', count: 3 },
      slots: { default: '<div class="body-content">hello</div>' },
    })
    // Header markup now comes from the shared DetailCardHeader.
    expect(wrapper.find('.dc-head__title').text()).toBe('Work Tracker')
    expect(wrapper.find('.dc-head__count').text()).toBe('3')
    expect(wrapper.find('.body-content').exists()).toBe(true)
  })

  it('starts open by default and toggles closed on header click', async () => {
    const wrapper = realMount(SidebarCard, {
      props: { title: 'Attachments' },
      slots: { default: '<div class="body-content">hello</div>' },
    })
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(true)

    await wrapper.find('.ant-collapse-header').trigger('click')
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(false)

    await wrapper.find('.ant-collapse-header').trigger('click')
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(true)
  })

  it('respects default-open="false"', () => {
    const wrapper = realMount(SidebarCard, {
      props: { title: 'Attachments', defaultOpen: false },
    })
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(false)
  })

  it('renders a fully custom #header slot instead of the default icon/title', () => {
    const wrapper = realMount(SidebarCard, {
      props: { title: 'ignored-when-header-slot-used' },
      slots: { header: '<span class="custom-header">Rakesh Rathod</span>' },
    })
    expect(wrapper.find('.custom-header').exists()).toBe(true)
    expect(wrapper.find('.dc-head__title').exists()).toBe(false)
  })

  it('renders #header-extra content in the header row without it being required', async () => {
    const wrapper = realMount(SidebarCard, {
      props: { title: 'Work Tracker' },
      slots: { 'header-extra': '<button class="add-btn">+</button>' },
    })
    expect(wrapper.find('.add-btn').exists()).toBe(true)

    // Clicking header-extra content also toggles the card (Ant does not stop
    // propagation for #extra automatically) — documented in the component;
    // this assertion locks that real behavior in so a future Ant upgrade
    // that changes it doesn't go unnoticed.
    await wrapper.find('.add-btn').trigger('click')
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(false)
  })

  it('exposes open() so a parent can force it open (e.g. a "start task" action)', async () => {
    const wrapper = realMount(SidebarCard, {
      props: { title: 'Work Tracker', defaultOpen: false },
    })
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(false)

    wrapper.vm.open()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.ant-collapse-item-active').exists()).toBe(true)
  })
})
