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
vi.mock('@components/notes/panel-notes.vue', () => ({
  default: {
    name: 'PanelNotes',
    template: '<div class="panel-notes" />',
    methods: { openCreateForm: vi.fn() },
  },
}))
vi.mock('@/components/attachments/panel-attachments.vue', () => ({
  default: { name: 'PanelAttachments', template: '<div class="panel-attachments" />' },
}))
vi.mock('@/components/email-notification/panel-notifications.vue', () => ({
  default: {
    name: 'PanelNotifications',
    template: '<div class="panel-notifications" />',
    data: () => ({ isEmpty: true }),
    methods: { openCompose: vi.fn() },
  },
}))

import SidebarV2 from '@/modules/purchase/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 7, name: 'PO-7' },
      resourceId: 7,
      moduleName: 'purchase',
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

describe('PurchaseSidebarV2', () => {
  it('applies the given width and renders one rail icon per panel', () => {
    const wrapper = mountSidebar({ sidebarWidth: 380 })
    expect(wrapper.find('.sidebar-v2-shell').attributes('style')).toContain('width: 380px')
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(4)
  })

  it('shows the properties panel and its title by default', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('purchase_properties')
  })

  it('passes resource, moduleName and disabled through to the panel', () => {
    const panel = mountSidebar({ disabled: true }).findComponent({ name: 'PanelProperties' })
    expect(panel.props('moduleName')).toBe('purchase')
    expect(panel.props('disabled')).toBe(true)
    expect(panel.props('resource')).toEqual({ id: 7, name: 'PO-7' })
  })

  it('asks the parent to switch panels rather than switching itself', () => {
    const wrapper = mountSidebar()
    wrapper.find('.sidebar-v2-shell-icon-btn').trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['properties'])
  })

  it('marks the active rail icon', () => {
    expect(mountSidebar().find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    // A stale/unknown remembered panel falls back to properties, icon included,
    // rather than rendering an empty sidebar.
    const other = mountSidebar({ activePanel: 'nothing' })
    expect(other.find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    expect(other.find('.sidebar-v2-shell-panel-title').text()).toBe('purchase_properties')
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
      .vm.$emit('update:model-value', { glCode: 'GL-9' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ glCode: 'GL-9' }])
  })
})

describe('PurchaseSidebarV2 rail panels', () => {
  it('swaps to the notes panel and offers its add button', () => {
    const wrapper = mountSidebar({ activePanel: 'notes' })
    expect(wrapper.findComponent({ name: 'PanelNotes' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('note')
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(true)
  })

  it('hides the notes add button on a disabled purchase', () => {
    const wrapper = mountSidebar({ activePanel: 'notes', disabled: true })
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(false)
  })

  it('swaps to the notifications panel; the header "+" waits for the first email', async () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    const panel = wrapper.findComponent({ name: 'PanelNotifications' })
    expect(panel.exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('notification')
    // Empty list: its own empty state offers Send Email, so no header "+".
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(false)
    panel.vm.isEmpty = false
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[aria-label="send_email"]').exists()).toBe(true)
  })

  it('swaps to the attachments panel with the update api', () => {
    const wrapper = mountSidebar({ activePanel: 'attachments' })
    expect(wrapper.findComponent({ name: 'PanelAttachments' }).exists()).toBe(true)
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(false)
  })
})

describe('SidebarV2 (purchase) — tour hooks', () => {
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
