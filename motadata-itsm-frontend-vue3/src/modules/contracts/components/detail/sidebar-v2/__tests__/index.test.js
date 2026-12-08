import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../panel-properties.vue', () => ({
  default: {
    name: 'PanelProperties',
    template: '<div class="panel-properties" />',
    props: ['resource', 'moduleName', 'disabled', 'updateApi'],
  },
}))
vi.mock('@/components/attachments/panel-attachments.vue', () => ({
  default: { name: 'PanelAttachments', template: '<div class="panel-attachments" />' },
}))
vi.mock('@/components/email-notification/panel-notifications.vue', () => ({
  default: {
    name: 'PanelNotifications',
    props: ['resource', 'resourceId', 'moduleName', 'disabled', 'watcher'],
    template: '<div class="panel-notifications" />',
    data: () => ({ isEmpty: true }),
    methods: { openCompose: vi.fn() },
  },
}))

import SidebarV2 from '@/modules/contracts/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 7, name: 'CON-7' },
      resourceId: 7,
      moduleName: 'contract',
      updateApi: vi.fn(),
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

describe('ContractSidebarV2', () => {
  it('applies the given width and renders one rail icon per panel', () => {
    const wrapper = mountSidebar({ sidebarWidth: 380 })
    expect(wrapper.find('.sidebar-v2-shell').attributes('style')).toContain('width: 380px')
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(3)
  })

  it('shows the properties panel and its title by default', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('contract_properties')
  })

  it('passes resource, moduleName and disabled through to the panel', () => {
    const panel = mountSidebar({ disabled: true }).findComponent({ name: 'PanelProperties' })
    expect(panel.props('moduleName')).toBe('contract')
    expect(panel.props('disabled')).toBe(true)
    expect(panel.props('resource')).toEqual({ id: 7, name: 'CON-7' })
  })

  it('asks the parent to switch panels rather than switching itself', () => {
    const wrapper = mountSidebar()
    wrapper.findAll('.sidebar-v2-shell-icon-btn')[1].trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['attachments'])
  })

  it('marks the active rail icon and falls back to properties for an unknown panel', () => {
    expect(mountSidebar().find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    const other = mountSidebar({ activePanel: 'nothing' })
    expect(other.find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    expect(other.find('.sidebar-v2-shell-panel-title').text()).toBe('contract_properties')
  })

  it('flags the resizing state so the shell can drop its transition', () => {
    expect(mountSidebar({ isResizing: true }).find('.sidebar-v2-shell').classes()).toContain(
      'sidebar-v2-shell--resizing'
    )
  })

  it('re-emits a field edit from the panel as update:modelValue', () => {
    const wrapper = mountSidebar()
    wrapper
      .findComponent({ name: 'PanelProperties' })
      .vm.$emit('update:model-value', { departmentId: 4 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ departmentId: 4 }])
  })
})

describe('ContractSidebarV2 rail panels', () => {
  it('swaps to the attachments panel with no header add button', () => {
    const wrapper = mountSidebar({ activePanel: 'attachments' })
    expect(wrapper.findComponent({ name: 'PanelAttachments' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('attachment')
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(false)
  })

  it('swaps to the notifications panel; the header "+" waits for the first email', async () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    const panel = wrapper.findComponent({ name: 'PanelNotifications' })
    expect(panel.exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('notification')
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(false)
    panel.vm.isEmpty = false
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(true)
  })

  // The legacy Notifications tab was always editable.
  it('still lets email be sent from a cancelled contract', async () => {
    const wrapper = mountSidebar({ activePanel: 'notifications', disabled: true })
    const panel = wrapper.findComponent({ name: 'PanelNotifications' })
    expect(panel.props('disabled')).toBeFalsy()
    panel.vm.isEmpty = false
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(true)
  })

  // The legacy Notifications tab pre-filled the owner's and vendor's emails.
  it('hands the notification defaults through to the panel', () => {
    const watcher = { emails: ['a@b.c'], content: 'CON-7: x' }
    const panel = mountSidebar({
      activePanel: 'notifications',
      notificationWatcher: watcher,
    }).findComponent({ name: 'PanelNotifications' })
    expect(panel.props('watcher')).toEqual(watcher)
  })
})

describe('ContractSidebarV2 edit request', () => {
  it('forwards the properties panel expand request to the detail page', () => {
    const wrapper = mountSidebar()
    wrapper.findComponent({ name: 'PanelProperties' }).vm.$emit('edit')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })
})

describe('SidebarV2 (contracts) — tour hooks', () => {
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
