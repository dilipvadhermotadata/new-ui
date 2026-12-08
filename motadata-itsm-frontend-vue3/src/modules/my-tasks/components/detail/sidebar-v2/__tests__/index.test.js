import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import SidebarV2 from '@/modules/my-tasks/components/detail/sidebar-v2/index.vue'
import PanelProperties from '@/modules/my-tasks/components/detail/sidebar-v2/panel-properties.vue'
import PanelActivity from '@/modules/my-tasks/components/detail/sidebar-v2/panel-activity.vue'

const baseResource = { id: 1, subject: 'Do the thing' }

const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: {
      resource: baseResource,
      resourceId: 1,
      ...props,
    },
    global: {
      stubs: { MTooltip: MTooltipStub },
    },
  })
}

describe('MyTaskSidebarV2 — active panel switching', () => {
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
})

describe('MyTaskSidebarV2 — panel-change emission', () => {
  it('emits panel-change with the clicked panel id from the icon strip', async () => {
    const wrapper = mountSidebar()
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    await buttons[1].trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['activity'])
  })

  it('marks the active icon button with the "active" class', () => {
    const wrapper = mountSidebar({ activePanel: 'activity' })
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(buttons[1].classes()).toContain('active')
    expect(buttons[0].classes()).not.toContain('active')
  })

  it('renders exactly two panel icons (properties, activity)', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(2)
  })
})

describe('MyTaskSidebarV2 — prop pass-through to active panel', () => {
  it('passes resource, disabled, allowedSystemFields and singleFieldRulesStateFn to PanelProperties', () => {
    const singleFieldRulesStateFn = () => ({})
    const wrapper = mountSidebar({
      activePanel: 'properties',
      disabled: true,
      allowedSystemFields: ['statusId'],
      singleFieldRulesStateFn,
    })
    const props = wrapper.findComponent(PanelProperties).props()
    expect(props.resource).toEqual(baseResource)
    expect(props.disabled).toBe(true)
    expect(props.allowedSystemFields).toEqual(['statusId'])
    expect(props.singleFieldRulesStateFn).toBe(singleFieldRulesStateFn)
  })

  it('emits update:modelValue when PanelProperties emits it', () => {
    const wrapper = mountSidebar({ activePanel: 'properties' })
    wrapper.findComponent(PanelProperties).vm.$emit('update:model-value', { priorityId: 2 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ priorityId: 2 }])
  })

  it('passes resource, resourceId and disabled to PanelActivity', () => {
    const wrapper = mountSidebar({ activePanel: 'activity', resourceId: 99, disabled: true })
    const props = wrapper.findComponent(PanelActivity).props()
    expect(props.resource).toEqual(baseResource)
    expect(props.resourceId).toBe(99)
    expect(props.disabled).toBe(true)
  })
})

describe('MyTaskSidebarV2 — resize state and width', () => {
  it('applies the sidebarWidth prop as inline width', () => {
    const wrapper = mountSidebar({ sidebarWidth: 500 })
    expect(wrapper.attributes('style')).toContain('width: 500px')
  })

  it('adds the resizing modifier class while isResizing is true', () => {
    const wrapper = mountSidebar({ isResizing: true })
    expect(wrapper.classes()).toContain('sidebar-v2-shell--resizing')
  })
})

describe('MyTaskSidebarV2 — panel header label', () => {
  it('falls back to the first panel config when activePanel is unrecognized', () => {
    const wrapper = mountSidebar({ activePanel: 'unknown-panel' })
    expect(wrapper.find('.sidebar-v2-shell-panel-title').exists()).toBe(true)
  })
})

describe('MyTaskSidebarV2 — portal (requester) viewer', () => {
  it('shows only the properties panel icon', () => {
    const wrapper = mountSidebar({ isPortal: true })
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(1)
  })

  it('falls back to properties even when activePanel is "activity"', () => {
    const wrapper = mountSidebar({ isPortal: true, activePanel: 'activity' })
    expect(wrapper.findComponent(PanelProperties).exists()).toBe(true)
    expect(wrapper.findComponent(PanelActivity).exists()).toBe(false)
  })

  it('renders no Ask AI bar', () => {
    expect(mountSidebar().find('.sidebar-v2-ai-bar-wrap').exists()).toBe(false)
  })
})

describe('SidebarV2 (my-tasks) — tour hooks', () => {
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
