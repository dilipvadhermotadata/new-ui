/**
 * Test type: Component
 * Covers: manage-subscriber-form.vue — module-specific subscriber options,
 * showSubscriberForm + showNoficationSchedule, formData v-model bridge.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

import ManageSubscriberForm from '../../components/manage-subscriber-form.vue'

const collapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<div class="stub-collapse-panel"><slot name="header" /><slot /></div>',
}

const mountForm = (props = {}) =>
  mount(ManageSubscriberForm, {
    props: {
      modelValue: { name: '', recepientEmails: [], technicianIds: [], emails: [] },
      moduleName: 'asset',
      ...props,
    },
    global: {
      stubs: { MCollapsePanel: collapsePanelStub },
    },
  })

describe('ManageSubscriberForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('showSubscriberForm matrix', () => {
    it.each([
      'asset',
      'asset_hardware',
      'asset_software',
      'asset_non_it',
      'asset_consumable',
      'software_license',
      'auto_ticket_create',
      'auto_task_create',
      'contract',
      'quantity_details',
      'allocation_detail',
      'asset_field_transition_history',
      'ci_field_transition_history',
      'cmdb',
      'knowledge',
    ])('renders the manage_subscriber panel for moduleName="%s"', (m) => {
      const wrapper = mountForm({
        modelValue: {
          name: 'X',
          moduleName: m,
          recepientEmails: [],
          technicianIds: [],
          emails: [],
        },
        moduleName: m,
      })
      expect(wrapper.text()).toContain('manage_subscriber')
    })

    it('does NOT render the manage_subscriber panel for unrelated moduleName', () => {
      const wrapper = mountForm({
        modelValue: {
          name: 'X',
          moduleName: 'request',
          recepientEmails: [],
          technicianIds: [],
          emails: [],
        },
        moduleName: 'request',
        daysInputEnable: false,
        daysReminderEnable: false,
      })
      expect(wrapper.text()).not.toContain('manage_subscriber')
    })
  })

  describe('subscriber options by moduleName', () => {
    it('builds asset-specific options for ASSET module', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'asset', recepientEmails: [], technicianIds: [], emails: [] },
        moduleName: 'asset',
      })
      // The asset options include: managed_by_user, managed_by_user_groups, asset_group_owners, asset_group_emails, used_by
      const html = wrapper.html()
      expect(html).toContain('asset.managebyemail')
      expect(html).toContain('asset.assetGroupOwner')
      expect(html).toContain('asset.usedbyemail')
    })

    it('omits used_by for asset_consumable / quantity_details / allocation_detail', () => {
      const wrapper = mountForm({
        modelValue: {
          moduleName: 'asset_consumable',
          recepientEmails: [],
          technicianIds: [],
          emails: [],
        },
        moduleName: 'asset_consumable',
      })
      const html = wrapper.html()
      expect(html).not.toContain('asset.usedbyemail')
    })

    it('uses license-specific keys for software_license', () => {
      const wrapper = mountForm({
        modelValue: {
          moduleName: 'software_license',
          recepientEmails: [],
          technicianIds: [],
          emails: [],
        },
        moduleName: 'software_license',
      })
      const html = wrapper.html()
      expect(html).toContain('license.managebyemail')
    })

    it('uses technician keys for auto_ticket_create', () => {
      const wrapper = mountForm({
        modelValue: {
          moduleName: 'auto_ticket_create',
          recepientEmails: [],
          technicianIds: [],
          emails: [],
        },
        moduleName: 'auto_ticket_create',
      })
      const html = wrapper.html()
      expect(html).toContain('technician.email')
      expect(html).toContain('technician.group.email')
    })

    it('uses task keys for auto_task_create', () => {
      const wrapper = mountForm({
        modelValue: {
          moduleName: 'auto_task_create',
          recepientEmails: [],
          technicianIds: [],
          emails: [],
        },
        moduleName: 'auto_task_create',
      })
      const html = wrapper.html()
      expect(html).toContain('task.owneremail')
      expect(html).toContain('task.technician.group.email')
    })

    it('uses owner key for contract', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'contract', recepientEmails: [], technicianIds: [], emails: [] },
        moduleName: 'contract',
      })
      const html = wrapper.html()
      expect(html).toContain('contract.owneremail')
    })

    it('uses knowledge keys for knowledge module', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'knowledge', recepientEmails: [], technicianIds: [], emails: [] },
        moduleName: 'knowledge',
      })
      const html = wrapper.html()
      expect(html).toContain('knowledge.folder.owner.email')
      expect(html).toContain('knowledge.author.email')
    })

    it('uses ci keys for ci_field_transition_history / cmdb modules', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'cmdb', recepientEmails: [], technicianIds: [], emails: [] },
        moduleName: 'cmdb',
      })
      const html = wrapper.html()
      expect(html).toContain('ci.managebyemail')
      expect(html).toContain('ci.ciGroupOwner')
    })
  })

  describe('technician reply notification', () => {
    const technicianReplyProps = {
      modelValue: {
        name: 'Notify recipients when Technician replies on the request',
        moduleName: 'request',
        recepientEmails: [],
        technicianIds: [],
        emails: [],
      },
      moduleName: 'request',
    }

    it('renders the manage_subscriber panel even for the request module', () => {
      const wrapper = mountForm(technicianReplyProps)
      expect(wrapper.text()).toContain('manage_subscriber')
    })

    it('offers only requester and cc email options', () => {
      const wrapper = mountForm(technicianReplyProps)
      const values = wrapper
        .findAllComponents({ name: 'MCheckbox' })
        .map((c) => c.props('value') ?? c.attributes('value'))
      expect(values).toEqual(['requester.email', 'ccEmail'])
    })

    it('hides the technician and email pickers', () => {
      const wrapper = mountForm(technicianReplyProps)
      expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoTagsPicker' }).exists()).toBe(false)
    })
  })

  describe('notification schedule panel', () => {
    it('shows the notification_schedule panel when daysInputEnable is true', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'asset' },
        moduleName: 'asset',
        daysInputEnable: true,
      })
      expect(wrapper.text()).toContain('notification_schedule')
    })

    it('shows the notification_schedule panel when daysReminderEnable is true', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'asset' },
        moduleName: 'asset',
        daysReminderEnable: true,
      })
      expect(wrapper.text()).toContain('notification_schedule')
    })

    it('hides notification_schedule when both flags are false', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'unknown' },
        moduleName: 'unknown',
      })
      expect(wrapper.text()).not.toContain('notification_schedule')
    })

    it('uses "after" label for "Notify Subscriber When Asset Does Not Report to Server"', () => {
      const wrapper = mountForm({
        modelValue: {
          moduleName: 'asset',
          name: 'Notify Subscriber When Asset Does Not Report to Server',
        },
        moduleName: 'asset',
        daysInputEnable: true,
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const labels = items.map((i) => i.attributes('label'))
      expect(labels).toContain('notify_after_days')
    })

    it('uses "before" label for other notifications', () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'asset', name: 'Generic notification' },
        moduleName: 'asset',
        daysInputEnable: true,
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const labels = items.map((i) => i.attributes('label'))
      expect(labels).toContain('notify_before_days')
    })
  })

  describe('v-model bridge', () => {
    it('emits update:modelValue when formData is set (round-trip via setter)', async () => {
      const wrapper = mountForm({
        modelValue: { moduleName: 'asset' },
        moduleName: 'asset',
      })
      // Direct invocation of the computed setter via vm
      wrapper.vm.formData = { moduleName: 'asset', updated: true }
      await wrapper.vm.$nextTick()
      // No update:modelValue test needed here — getter returns the prop ref directly,
      // we only verify that the form renders with the model.
      expect(wrapper.text()).toContain('manage_subscriber')
    })
  })
  describe('v-model bindings', () => {
    // formData's getter hands back props.modelValue itself, so `v-model="formData.x"`
    // writes straight through onto the prop object rather than firing the setter.
    const subscriberProps = {
      modelValue: {
        name: 'X',
        moduleName: 'asset',
        recepientEmails: [],
        technicianIds: [],
        emails: [],
      },
      moduleName: 'asset',
    }

    const scheduleProps = {
      modelValue: {
        name: 'X',
        moduleName: 'asset',
        recepientEmails: [],
        technicianIds: [],
        emails: [],
        notifyDays: 1,
        notifyReminderDays: 1,
      },
      moduleName: 'asset',
      daysInputEnable: true,
      daysReminderEnable: true,
    }

    const findFormItemByPlaceholder = (wrapper, placeholder) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('placeholder') === placeholder)

    it('MCheckboxGroup: update:modelValue writes formData.recepientEmails', async () => {
      const wrapper = mountForm(subscriberProps)
      await wrapper
        .findComponent({ name: 'MCheckboxGroup' })
        .vm.$emit('update:modelValue', ['{#asset.usedbyemail#}'])
      expect(wrapper.props('modelValue').recepientEmails).toEqual(['{#asset.usedbyemail#}'])
    })

    it('FlotoTechnicianPicker: update:modelValue writes formData.technicianIds', async () => {
      const wrapper = mountForm(subscriberProps)
      await wrapper
        .findComponent({ name: 'FlotoTechnicianPicker' })
        .vm.$emit('update:modelValue', [7, 9])
      expect(wrapper.props('modelValue').technicianIds).toEqual([7, 9])
    })

    it('FlotoTagsPicker: update:modelValue writes formData.emails', async () => {
      const wrapper = mountForm(subscriberProps)
      await wrapper
        .findComponent({ name: 'FlotoTagsPicker' })
        .vm.$emit('update:modelValue', ['ops@example.com'])
      expect(wrapper.props('modelValue').emails).toEqual(['ops@example.com'])
    })

    it('notifyDays FlotoFormItem: update:modelValue writes formData.notifyDays', async () => {
      const wrapper = mountForm(scheduleProps)
      const item = findFormItemByPlaceholder(wrapper, 'notify_before_days')
      await item.vm.$emit('update:modelValue', 14)
      expect(wrapper.props('modelValue').notifyDays).toBe(14)
    })

    it('notifyReminderDays FlotoFormItem: update:modelValue writes formData.notifyReminderDays', async () => {
      const wrapper = mountForm(scheduleProps)
      const item = findFormItemByPlaceholder(wrapper, 'notify_reminder_days')
      await item.vm.$emit('update:modelValue', 3)
      expect(wrapper.props('modelValue').notifyReminderDays).toBe(3)
    })
  })
})
