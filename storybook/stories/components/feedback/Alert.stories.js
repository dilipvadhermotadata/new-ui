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

export const Types = {
  render: () => ({
    components: { MAlert },
    template: `
      <div class="sb-col" style="max-width:640px">
        <MAlert type="success" :closable="false">
          <template #message>Request resolved</template>
          <template #description>INC-1038 was resolved by Aarav Shah. The requester has been notified.</template>
        </MAlert>
        <MAlert type="info" :closable="false">
          <template #message>Scheduled maintenance</template>
          <template #description>Exchange Online will be unavailable on Saturday from 22:00 to 23:30 IST.</template>
        </MAlert>
        <MAlert type="warning" :closable="false">
          <template #message>SLA at risk</template>
          <template #description>3 high-priority incidents breach their response SLA within the hour.</template>
        </MAlert>
        <MAlert type="error" :closable="false">
          <template #message>Import failed</template>
          <template #description>Row 14: "Department" value "Facilites" does not exist.</template>
        </MAlert>
      </div>`,
  }),
}

export const Banner = {
  render: () => ({
    components: { MAlert },
    template: `
      <div class="sb-col" style="max-width:640px">
        <MAlert type="info" banner :closable="false">This request is read-only because it is closed.</MAlert>
        <MAlert type="warning" banner :closable="false">Your session expires in 5 minutes. Save your changes.</MAlert>
        <MAlert type="error" banner :closable="false">2 of 12 requests could not be updated. Review the errors below.</MAlert>
        <MAlert type="success" banner>Mail server connection verified.</MAlert>
      </div>`,
  }),
}

export const WithoutIcon = { args: { showIcon: false, type: 'info', message: 'Heads up', description: 'Approvals are routed to the department head when the cost exceeds ₹50,000.' } }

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

/** Last on the page: which variant for which use case (CODE SUGGESTED; DEV SUGGESTED has its own page). */
export const Rules = rulesStory('Alert')
