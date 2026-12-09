import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import MAlert from '@ui/components/Alert/Alert.vue'

/**
 * An inline, persistent message inside a page or form: SLA breach warnings,
 * import errors, read-only notices. Use a **banner** for a one-line strip at the
 * top of a panel. For transient feedback after an action use a toast; for
 * something that needs a decision use a modal / `confirm()`.
 *
 * Defaults to `type="success"`, `closable` and `showIcon` **on**. A non-banner
 * alert always renders a description — when you don't pass the `description`
 * slot it shows the placeholder text "Some description about the message", so
 * always fill it (or use `banner`).
 */
const meta = {
  title: 'Components/Alert',
  component: MAlert,
  argTypes: {
    type: { control: 'inline-radio', options: ['success', 'info', 'warning', 'error'] },
    banner: { control: 'boolean', description: 'Compact one-line strip; content goes in the default slot.' },
    showIcon: { control: 'boolean' },
    closable: { control: 'boolean' },
    message: { control: 'text', description: 'Title (`message` slot).', table: { category: 'Slots' } },
    description: { control: 'text', description: 'Body text (`description` slot).', table: { category: 'Slots' } },
    default: { control: false, description: 'Banner content.', table: { category: 'Slots' } },
    icon: { control: false, description: 'Replaces the type icon.', table: { category: 'Slots' } },
    'close-btn': { control: false, description: 'Replaces the × close icon.', table: { category: 'Slots' } },
    onClose: { action: 'close', table: { category: 'Events' } },
  },
  args: {
    type: 'warning',
    banner: false,
    showIcon: true,
    closable: true,
    message: 'SLA at risk',
    description: 'INC-1042 "VPN disconnects every 10 minutes" breaches its resolution SLA in 45 minutes.',
  },
  render: (args) => ({
    components: { MAlert },
    setup: () => ({ args }),
    template: `
      <div style="max-width:640px">
        <MAlert :type="args.type" :banner="args.banner" :show-icon="args.showIcon" :closable="args.closable">
          <template v-if="args.banner">{{ args.message }}</template>
          <template #message>{{ args.message }}</template>
          <template #description>{{ args.description }}</template>
        </MAlert>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/* The real place: Organization › SSL certificate › Apply Status dialog (ssl-certificate-apply-status-modal.vue).
   520 px wide, two service rows, then one banner for the result. Texts are the product's own strings. */
const sslDialog = (title, rows, alert) => `
  <div class="ant-modal sb-dialog" style="position:static;top:0;width:520px;max-width:100%;margin:0;padding:0">
    <div class="ant-modal-content">
      <div class="ant-modal-header"><div class="ant-modal-title">${title}</div></div>
      <div class="ant-modal-body">
        <div class="flex flex-col gap-2 mb-3">
          ${rows.map(([name, label, color]) => `<div class="flex items-center justify-between border border-neutral-lighter rounded px-3 py-2"><span>${name}</span><span style="color:var(${color});font-size:12px">${label}</span></div>`).join('')}
        </div>
        ${alert}
      </div>
      <div class="ant-modal-footer"><div class="flex justify-end gap-2 w-full"><MButton variant="primary">Close</MButton></div></div>
    </div>
  </div>`

/** The four types where the product really shows them: the SSL certificate "Apply Status" dialog (520 px). */
export const Types = {
  render: () => ({
    components: { MAlert },
    template: `
      <div class="sb-dialogs">
        ${sslDialog('SSL certificate applied successfully.', [['Web Server', 'Success', '--secondary-green'], ['RDP', 'Success', '--secondary-green']],
          '<MAlert type="success" banner :closable="false">SSL certificate applied successfully.</MAlert>')}
        ${sslDialog('SSL certificate applied to some services.', [['Web Server', 'Success', '--secondary-green'], ['RDP', 'Failed', '--secondary-red']],
          '<MAlert type="warning" banner :closable="false">SSL certificate applied to some services.</MAlert>')}
        ${sslDialog('SSL certificate apply failed.', [['Web Server', 'Failed', '--secondary-red'], ['RDP', 'Failed', '--secondary-red']],
          '<MAlert type="error" banner :closable="false">SSL certificate apply failed.</MAlert>')}
        ${sslDialog('Apply Status', [['Web Server', 'Pending', '--neutral-regular'], ['RDP', 'Pending', '--neutral-regular']],
          '<MAlert type="info" banner :closable="false">This apply status is no longer available.</MAlert>')}
      </div>`,
  }),
}

/** Full-width banners as the product shows them: above a list, on the dashboard, in a change. */
export const Banner = {
  render: () => ({
    components: { MAlert },
    template: `
      <div class="sb-col">
        <MAlert type="error" banner :closable="false">Requests bulk operation failed because of error. <a href="javascript:;">View error details</a></MAlert>
        <MAlert type="warning" banner :closable="false">Change schedule conflict detected. <a href="javascript:;">Click here to view.</a></MAlert>
        <MAlert type="info" banner>Configure Security Questions?</MAlert>
        <MAlert type="success" banner :closable="false">SSL certificate applied successfully.</MAlert>
      </div>`,
  }),
}

/**
 * Without the icon (showIcon off), as the product does on the bulk-operation errors above lists (35 places).
 * CODE: today the text touches the left edge (the product banner has no left padding without its icon).
 * CODE SUGGESTED: a 16 px inset left and right, in line with the list cells below; keep this for banners directly above a list.
 */
export const WithoutIcon = {
  render: () => ({
    components: { MAlert },
    template: `
      <div class="sb-col">
        <MAlert type="error" banner :show-icon="false" :closable="false">Requests bulk operation failed because of error. <a href="javascript:;">View error details</a></MAlert>
        <MAlert type="warning" banner :show-icon="false" :closable="false">SSL certificate applied to some services.</MAlert>
        <MAlert type="info" banner :show-icon="false" :closable="false">This apply status is no longer available.</MAlert>
        <MAlert type="success" banner :show-icon="false" :closable="false">SSL certificate applied successfully.</MAlert>
      </div>`,
  }),
}

export const CustomIcon = {
  render: () => ({
    components: { MAlert },
    template: `
      <div style="max-width:640px">
        <MAlert type="error" banner :closable="false">
          <template #icon><MIcon name="times-circle" /></template>
          <div>Attachment "network-diagram.vsdx" exceeds the 10 MB limit.</div>
        </MAlert>
      </div>`,
  }),
}

export const LongContent = {
  args: {
    type: 'error',
    message: 'Could not save the change request',
    description:
      'The change window you selected (Saturday 22:00 – Sunday 02:00) overlaps the blackout period defined for the Finance department, and the CAB approval from Ravi Kumar has expired. Pick another window or request a new approval before resubmitting. If you believe this is wrong, contact the Change Manager.',
  },
}

/** Clicking × removes the alert and fires `close`. */
export const Closable = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('SLA at risk')).toBeVisible())
    await userEvent.click(canvasElement.querySelector('.ant-alert-close-icon'))
    await waitFor(() => expect(canvas.queryByText('SLA at risk')).toBeNull())
  },
}

/** Last on the page: which variant for which use case (CODE SUGGESTED; DEV SUGGESTED has its own page). */
export const Rules = rulesStory('Alert')

/** Every type and option, with product usage. */
export const AllVariants = allVariants({
  component: MAlert,
  name: 'MAlert',
  slot: 'Alert message',
  base: { banner: true },
  wrap: box(300),
  intro: '73 of 74 product alerts are banners; 54 are errors.',
  sections: [
    { prop: 'type', default: 'success', values: ['success', 'info', 'warning', 'error'] },
    { prop: 'banner', hint: 'off = message + description block', default: 'false', values: [true, false] },
    { prop: 'showIcon', default: 'true', values: [true, false] },
    { prop: 'closable', default: 'true', values: [true, false] },
  ],
})
