/**
 * Test type: Component
 * Covers: modules/user-survey/components/detail/sidebar-v2/index.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/modules/user-survey/components/detail/sidebar-v2/panel-properties.vue', () => ({
  default: {
    name: 'PanelProperties',
    props: ['resource', 'moduleName', 'disabled'],
    emits: ['update:model-value'],
    template: '<div class="panel-properties" />',
  },
}))

vi.mock('@/components/email-notification/panel-notifications.vue', () => ({
  default: {
    name: 'PanelNotifications',
    props: ['resource', 'resourceId', 'moduleName', 'disabled', 'watcher'],
    data: () => ({ isEmpty: false }),
    methods: { openCompose: vi.fn() },
    template: '<div class="panel-notifications" />',
  },
}))

import SidebarV2 from '@/modules/user-survey/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: { resource: { id: 1 }, moduleName: 'user_survey', ...props },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          props: ['ariaLabel'],
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('UserSurveySidebarV2', () => {
  // Notifications sit on the rail as on ticket; the legacy page had no notes or attachments.
  it('rails properties and notifications', () => {
    const ids = mountSidebar()
      .findAll('[data-panel]')
      .map((b) => b.attributes('data-panel'))
    expect(ids).toEqual(['properties', 'notifications'])
  })

  it('opens notifications for this survey, never disabled, with the assignee as recipient', () => {
    const panel = mountSidebar({
      activePanel: 'notifications',
      disabled: true,
      watcher: { emails: ['a@b.c'] },
    }).findComponent({ name: 'PanelNotifications' })
    expect(panel.props()).toMatchObject({
      resourceId: 1,
      moduleName: 'user_survey',
      watcher: { emails: ['a@b.c'] },
    })
    expect(panel.props('disabled')).toBeFalsy()
  })

  it('offers Send Email from the panel header once the list has mail', async () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    await wrapper.vm.$nextTick()
    const add = wrapper.find('button[aria-label="send_email"]')
    expect(add.exists()).toBe(true)
  })

  it('passes the edit gate down to the properties panel', () => {
    const panel = mountSidebar({ disabled: true }).findComponent({ name: 'PanelProperties' })
    expect(panel.props('disabled')).toBe(true)
  })

  it('forwards field changes to the host', () => {
    const wrapper = mountSidebar()
    wrapper.findComponent({ name: 'PanelProperties' }).vm.$emit('update:model-value', { owner: 2 })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ owner: 2 }])
  })

  it('emits panel-change from the rail', async () => {
    const wrapper = mountSidebar()
    await wrapper.find('[data-panel="properties"]').trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['properties'])
  })

  it('falls back to properties for an unknown saved panel', () => {
    expect(mountSidebar({ activePanel: 'notes' }).find('.panel-properties').exists()).toBe(true)
  })

  it('has no tour trigger on the rail', () => {
    expect(mountSidebar().findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(false)
  })
})
