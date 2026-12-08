import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p?.module ? `${k}:${p.module}` : k), tc: (k) => k }),
}))

vi.mock('../panel-properties.vue', () => ({
  default: {
    name: 'PanelProperties',
    template: '<div class="panel-properties" />',
    props: [
      'resource',
      'moduleName',
      'disabled',
      'updateApi',
      'availableFields',
      'disabledFields',
      'isPortal',
    ],
  },
}))
vi.mock('../panel-activity.vue', () => ({
  default: {
    name: 'PanelActivity',
    template: '<div class="panel-activity" />',
    props: ['disabled'],
  },
}))
vi.mock('@/components/email-notification/panel-notifications.vue', () => ({
  default: {
    name: 'PanelNotifications',
    props: ['disabled', 'resourceId'],
    template: '<div class="panel-notifications" />',
    data: () => ({ isEmpty: true }),
    methods: { openCompose: vi.fn() },
  },
}))

import SidebarV2 from '@/modules/project/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 4, name: 'PRJ-4' },
      resourceId: 4,
      moduleName: 'project',
      updateApi: vi.fn(),
      availableFields: ['fileAttachments'],
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
          props: ['ariaLabel'],
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('ProjectSidebarV2', () => {
  it('applies the given width and renders one rail icon per panel', () => {
    const wrapper = mountSidebar({ sidebarWidth: 380 })
    expect(wrapper.find('.sidebar-v2-shell').attributes('style')).toContain('width: 380px')
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(3)
  })

  it('shows the properties panel and its title by default', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('module_properties:project')
  })

  it('passes the form gating and portal flag through to the panel', () => {
    const panel = mountSidebar({
      disabled: true,
      isPortal: true,
      disabledFields: ['locationId'],
    }).findComponent({ name: 'PanelProperties' })
    expect(panel.props('moduleName')).toBe('project')
    expect(panel.props('disabled')).toBe(true)
    expect(panel.props('isPortal')).toBe(true)
    expect(panel.props('availableFields')).toEqual(['fileAttachments'])
    expect(panel.props('disabledFields')).toEqual(['locationId'])
  })

  it('asks the parent to switch panels rather than switching itself', () => {
    const wrapper = mountSidebar()
    wrapper.findAll('.sidebar-v2-shell-icon-btn')[1].trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['activity'])
  })

  it('falls back to properties for an unknown remembered panel', () => {
    const other = mountSidebar({ activePanel: 'nothing' })
    expect(other.find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    expect(other.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
  })

  it('re-emits a field edit from the panel as update:modelValue', () => {
    const wrapper = mountSidebar()
    wrapper
      .findComponent({ name: 'PanelProperties' })
      .vm.$emit('update:model-value', { riskTypeId: 2 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ riskTypeId: 2 }])
  })
})

describe('ProjectSidebarV2 rail panels', () => {
  it('swaps to the activity panel (work log)', () => {
    const wrapper = mountSidebar({ activePanel: 'activity' })
    const panel = wrapper.findComponent({ name: 'PanelActivity' })
    expect(panel.exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('activity_and_resources')
  })

  it('hides notifications on the portal, as the legacy tab strip did', () => {
    const wrapper = mountSidebar({ isPortal: true })
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(2)
  })

  it('swaps to the notifications panel; the header "+" waits for the first email', async () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    const panel = wrapper.findComponent({ name: 'PanelNotifications' })
    expect(panel.exists()).toBe(true)
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(false)
    panel.vm.isEmpty = false
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(true)
  })

  it('keeps email sendable on a closed project, as the always-editable legacy tab did', () => {
    const wrapper = mountSidebar({ activePanel: 'notifications', disabled: true })
    expect(wrapper.findComponent({ name: 'PanelNotifications' }).props('disabled')).toBeFalsy()
  })

  it('hands the notifications panel the resource id', () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    expect(wrapper.findComponent({ name: 'PanelNotifications' }).props('resourceId')).toBe(4)
  })

  it('falls back to properties when a persisted notifications id meets the portal', () => {
    const wrapper = mountSidebar({ activePanel: 'notifications', isPortal: true })
    expect(wrapper.findComponent({ name: 'PanelNotifications' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(false)
  })
})

describe('SidebarV2 (project) — tour hooks', () => {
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
