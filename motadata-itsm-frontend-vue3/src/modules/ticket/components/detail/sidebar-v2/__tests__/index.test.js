import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import SidebarV2 from '@/modules/ticket/components/detail/sidebar-v2/index.vue'
import PanelProperties from '@/modules/ticket/components/detail/sidebar-v2/panel-properties.vue'
import PanelActivity from '@/modules/ticket/components/detail/sidebar-v2/panel-activity.vue'
import PanelAi from '@/modules/ticket/components/detail/sidebar-v2/panel-ai.vue'
import PanelNotifications from '@/components/email-notification/panel-notifications.vue'

const baseResource = { id: 1 }

// The global MTooltip stub only renders the default slot, so the icon strip's
// #trigger-slotted MButton never reaches the DOM. Render both slots locally.
const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: {
      resource: baseResource,
      resourceId: 1,
      moduleName: 'request',
      ...props,
    },
    global: {
      stubs: { MTooltip: MTooltipStub },
    },
  })
}

describe('SidebarV2 (ticket) — active panel switching', () => {
  it('renders PanelProperties by default', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent(PanelProperties).exists()).toBe(true)
    expect(wrapper.findComponent(PanelActivity).exists()).toBe(false)
  })

  it('renders PanelActivity when activePanel is "activity"', () => {
    const wrapper = mountSidebar({ activePanel: 'activity' })
    expect(wrapper.findComponent(PanelActivity).exists()).toBe(true)
    expect(wrapper.findComponent(PanelProperties).exists()).toBe(false)
  })

  it('renders PanelAi when activePanel is "ai"', () => {
    const wrapper = mountSidebar({ activePanel: 'ai' })
    expect(wrapper.findComponent(PanelAi).exists()).toBe(true)
  })

  it('renders PanelNotifications when activePanel is "notifications"', () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    expect(wrapper.findComponent(PanelNotifications).exists()).toBe(true)
  })
})

describe('SidebarV2 (ticket) — panel-change emission', () => {
  it('emits panel-change with the clicked panel id from the icon strip', async () => {
    const wrapper = mountSidebar()
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    // properties, activity, ai, notifications — click "activity" (2nd icon).
    await buttons[1].trigger('click')
    expect(wrapper.emitted('panel-change')).toBeTruthy()
    expect(wrapper.emitted('panel-change')[0]).toEqual(['activity'])
  })

  it('relays the properties panel edit request up to the detail page', () => {
    const wrapper = mountSidebar({ activePanel: 'properties' })
    wrapper.findComponent({ name: 'PanelProperties' }).vm.$emit('edit')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('marks the active icon button with the "active" class', () => {
    const wrapper = mountSidebar({ activePanel: 'ai' })
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(buttons[2].classes()).toContain('active')
    expect(buttons[0].classes()).not.toContain('active')
  })
})

describe('SidebarV2 (ticket) — prop pass-through to active panel', () => {
  it('passes resource/moduleName/disabled and field-control props to PanelProperties', () => {
    const isRequiredFn = () => true
    const wrapper = mountSidebar({
      activePanel: 'properties',
      moduleName: 'change',
      disabled: true,
      allowedFields: ['categoryId'],
      hiddenFields: ['vendor'],
      isRequiredFn,
      changeStage: 'approval',
      isTicketClosed: true,
    })
    const props = wrapper.findComponent(PanelProperties).props()
    expect(props.moduleName).toBe('change')
    expect(props.disabled).toBe(true)
    expect(props.allowedFields).toEqual(['categoryId'])
    expect(props.hiddenFields).toEqual(['vendor'])
    expect(props.isRequiredFn).toEqual(isRequiredFn)
    expect(props.changeStage).toBe('approval')
    expect(props.isTicketClosed).toBe(true)
  })

  it('emits update:modelValue when PanelProperties emits it', () => {
    const wrapper = mountSidebar({ activePanel: 'properties' })
    wrapper.findComponent(PanelProperties).vm.$emit('update:modelValue', { subject: 'x' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ subject: 'x' }])
  })

  it('passes resourceId and isSimilarityEnabled through to PanelAi and relays relation-added', () => {
    const wrapper = mountSidebar({ activePanel: 'ai', resourceId: 42, isSimilarityEnabled: true })
    const panel = wrapper.findComponent(PanelAi)
    expect(panel.props().resourceId).toBe(42)
    expect(panel.props().isSimilarityEnabled).toBe(true)

    panel.vm.$emit('relation-added', { id: 7 })
    expect(wrapper.emitted('relation-added')[0]).toEqual([{ id: 7 }])
  })
})

describe('SidebarV2 (ticket) — portal mode', () => {
  it('restricts the icon strip to Properties only in portal mode', () => {
    const wrapper = mountSidebar({ isPortal: true })
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(buttons).toHaveLength(1)
  })

  it('shows all four panels in the icon strip outside portal mode', () => {
    const wrapper = mountSidebar({ isPortal: false })
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(4)
  })
})

describe('SidebarV2 (ticket) — resize state and width', () => {
  it('applies the sidebarWidth prop as inline width', () => {
    const wrapper = mountSidebar({ sidebarWidth: 420 })
    expect(wrapper.attributes('style')).toContain('width: 420px')
  })

  it('adds the resizing modifier class while isResizing is true', () => {
    const wrapper = mountSidebar({ isResizing: true })
    expect(wrapper.classes()).toContain('sidebar-v2-shell--resizing')
  })
})

describe('SidebarV2 (ticket) — panel header label', () => {
  it('shows the active panel label in the header', () => {
    const wrapper = mountSidebar({ activePanel: 'activity' })
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('activity_and_resources')
  })
})

describe('SidebarV2 (ticket) — approver access', () => {
  const access = { panels: ['properties', 'activity'], slaHistory: false }

  it('shows only the panels listed in access.panels in the rail', async () => {
    const wrapper = mountSidebar({ access })
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(buttons).toHaveLength(2)
    await buttons[1].trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['activity'])
  })

  it('falls back to the first allowed panel when the remembered one is not visible', () => {
    const wrapper = mountSidebar({ access, activePanel: 'ai' })
    expect(wrapper.findComponent(PanelAi).exists()).toBe(false)
    expect(wrapper.findComponent(PanelProperties).exists()).toBe(true)
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(buttons[0].classes()).toContain('active')
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('module_properties')
  })

  it('passes access.slaHistory to PanelProperties as showSlaHistory', () => {
    const wrapper = mountSidebar({ access })
    expect(wrapper.findComponent(PanelProperties).props('showSlaHistory')).toBe(false)
    const allowed = mountSidebar({ access: { panels: ['properties'], slaHistory: true } })
    expect(allowed.findComponent(PanelProperties).props('showSlaHistory')).toBe(true)
  })

  it('keeps the existing behaviour when access is unset', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(4)
    expect(wrapper.findComponent(PanelProperties).props('showSlaHistory')).toBe(true)

    const portal = mountSidebar({ isPortal: true, portalPanels: ['properties', 'activity'] })
    expect(portal.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(2)
  })

  it('access overrides portalPanels', () => {
    const wrapper = mountSidebar({ isPortal: true, portalPanels: ['properties'], access })
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(2)
  })
})

describe('SidebarV2 (ticket) — tour hooks', () => {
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
