import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  // Interpolates so the panel title assertion can prove the module name is
  // what gets substituted into `module_properties`.
  useI18n: () => ({
    t: (k, args) => (args ? `${k}:${Object.values(args).join(',')}` : k),
    tc: (k) => k,
  }),
}))

import SidebarV2 from '@/modules/remote-deployment/components/detail/sidebar-v2/index.vue'
import PanelProperties from '@/modules/remote-deployment/components/detail/sidebar-v2/panel-properties.vue'

const baseResource = { id: 1, name: 'RD-1' }

// The global MTooltip stub (src/tests/setup.js) only renders the default slot,
// so the icon strip's #trigger-slotted MButton never reaches the DOM.
const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: { resource: baseResource, moduleName: 'patch_remote_deployment', ...props },
    global: { stubs: { MTooltip: MTooltipStub } },
  })
}

describe('RemoteDeploymentSidebarV2 — panels', () => {
  it('renders PanelProperties by default', () => {
    expect(mountSidebar().findComponent(PanelProperties).exists()).toBe(true)
  })

  // One panel — unlike patch's three — titled after the record type rather
  // than a generic "Other Info".
  it('exposes a single properties panel titled after the module', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(1)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe(
      'module_properties:patch_remote_deployment'
    )
  })

  it('falls back to the properties panel for an unknown activePanel', () => {
    const wrapper = mountSidebar({ activePanel: 'nope' })
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe(
      'module_properties:patch_remote_deployment'
    )
  })

  it('emits panel-change with the clicked panel id', async () => {
    const wrapper = mountSidebar()
    await wrapper.find('.sidebar-v2-shell-icon-btn').trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['properties'])
  })

  it('marks the active panel icon', () => {
    expect(mountSidebar().find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
  })
})

describe('RemoteDeploymentSidebarV2 — shell sizing', () => {
  it('applies the resizable width from the layout composable', () => {
    expect(mountSidebar({ sidebarWidth: 420 }).attributes('style')).toContain('width: 420px')
  })

  it('flags itself while a drag is in progress so the width transition is suspended', () => {
    expect(mountSidebar({ isResizing: true }).classes()).toContain('sidebar-v2-shell--resizing')
    expect(mountSidebar().classes()).not.toContain('sidebar-v2-shell--resizing')
  })
})

describe('RemoteDeploymentSidebarV2 — field edits', () => {
  it('forwards a panel field change up to the orchestrator', () => {
    const wrapper = mountSidebar()
    wrapper.findComponent(PanelProperties).vm.$emit('update:model-value', { retryCount: 2 })
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ retryCount: 2 }])
  })

  it('passes disabled through to the panel', () => {
    const wrapper = mountSidebar({ disabled: true })
    expect(wrapper.findComponent(PanelProperties).props('disabled')).toBe(true)
  })
})

describe('SidebarV2 (remote-deployment) — tour hooks', () => {
  it('mounts the in-app guide trigger under the panel icons', () => {
    const wrapper = mountSidebar()
    expect(wrapper.find('.sidebar-v2-shell-icons .sidebar-v2-shortcut-trigger').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(true)
  })

  // The detail tour pairs its bullets with rail buttons by this attribute.
  it('tags every panel button with its panel id', () => {
    const wrapper = mountSidebar()
    const ids = wrapper.findAll('[data-panel]').map((b) => b.attributes('data-panel'))
    expect(ids[0]).toBe('properties')
    expect(ids.length).toBe(wrapper.vm.panels?.length ?? wrapper.vm.PANELS?.length ?? ids.length)
  })
})
