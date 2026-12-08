import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import SidebarV2 from '@/modules/ticket/components/detail/sidebar-v2/index.vue'
import PanelActivity from '@/modules/ticket/components/detail/sidebar-v2/panel-activity.vue'
import PanelNotifications from '@/components/email-notification/panel-notifications.vue'

// Work Log and Notifications left the tab bar for this rail, so the rail is
// where their tab-level form-rule Disable has to land.
function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: { resource: { id: 1 }, resourceId: 1, moduleName: 'request', ...props },
  })
}

const rulesFn = (state) => (key) => state[key] || {}

describe('SidebarV2 (ticket) — form rules on rail panels', () => {
  it('disables the work log controls when a rule disables work_log', () => {
    const wrapper = mountSidebar({
      activePanel: 'activity',
      singleFieldRulesStateFn: rulesFn({ work_log: { disable: true } }),
    })
    const panel = wrapper.findComponent(PanelActivity)
    expect(panel.props('worklogDisabled')).toBe(true)
    expect(panel.props('attachmentsDisabled')).toBe(false)
  })

  it('passes attachment hide and disable rules to the activity panel', () => {
    const wrapper = mountSidebar({
      activePanel: 'activity',
      hiddenFields: ['fileAttachments'],
      singleFieldRulesStateFn: rulesFn({ fileAttachments: { disable: true } }),
    })
    const panel = wrapper.findComponent(PanelActivity)
    expect(panel.props('attachmentsHidden')).toBe(true)
    expect(panel.props('attachmentsDisabled')).toBe(true)
    expect(panel.props('worklogDisabled')).toBe(false)
  })

  it('disables notifications when a rule disables email_notification', () => {
    const wrapper = mountSidebar({
      activePanel: 'notifications',
      singleFieldRulesStateFn: rulesFn({ email_notification: { disable: true } }),
    })
    expect(wrapper.findComponent(PanelNotifications).props('disabled')).toBe(true)
  })

  it('leaves notifications enabled without a rule', () => {
    const wrapper = mountSidebar({ activePanel: 'notifications' })
    expect(wrapper.findComponent(PanelNotifications).props('disabled')).toBe(false)
  })

  // Work Log / Notifications were alwaysEditable tabs: only their own rule locks them,
  // while attachments are a ticket field and still follow the ticket's disabled state.
  it('keeps work log editable but locks attachments when the ticket is disabled', () => {
    const wrapper = mountSidebar({ activePanel: 'activity', disabled: true })
    const panel = wrapper.findComponent(PanelActivity)
    expect(panel.props('worklogDisabled')).toBe(false)
    expect(panel.props('attachmentsDisabled')).toBe(true)
  })

  it('keeps notifications enabled when only the ticket is disabled', () => {
    const wrapper = mountSidebar({ activePanel: 'notifications', disabled: true })
    expect(wrapper.findComponent(PanelNotifications).props('disabled')).toBe(false)
  })
})
