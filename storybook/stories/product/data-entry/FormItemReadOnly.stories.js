import FlotoFormItemReadOnly from '@components/_base-form-item-read-only.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Label + value laid out exactly like a form field, but not editable — for
 * view-mode details (execution logs, approval summaries) next to real fields.
 * Long values truncate. For an editable field use `FlotoFormItem`.
 */
const meta = {
  title: 'App Components/Forms/Form Item Read Only',
  component: FlotoFormItemReadOnly,
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text', description: 'Default slot content' },
    default: { control: false, description: 'Value', table: { category: 'Slots' } },
  },
  args: { label: 'Assigned Group', value: 'Network Team' },
  render: (args) => ({
    components: { FlotoFormItemReadOnly },
    setup: () => ({ args }),
    template: '<div style="width:320px"><FlotoFormItemReadOnly :label="args.label">{{ args.value }}</FlotoFormItemReadOnly></div>',
  }),
}
export default meta

export const Playground = {}

/** Execution log header row, as in the advanced workflow module. */
export const DetailRow = {
  name: 'Detail row',
  render: () => ({
    components: { FlotoFormItemReadOnly },
    template: `
      <div class="flex" style="width:820px">
        <FlotoFormItemReadOnly label="Start Time" class="px-2 w-1/4">04 Dec 2026, 09:12</FlotoFormItemReadOnly>
        <FlotoFormItemReadOnly label="End Time" class="px-2 w-1/4">04 Dec 2026, 09:13</FlotoFormItemReadOnly>
        <FlotoFormItemReadOnly label="Duration" class="px-2 w-1/4">48 sec</FlotoFormItemReadOnly>
        <FlotoFormItemReadOnly label="Status" class="px-2 w-1/4"><MTag :closable="false" color="green">Completed</MTag></FlotoFormItemReadOnly>
      </div>`,
  }),
}

export const LongValue = {
  name: 'Long value',
  args: {
    label: 'Subject',
    value: 'Users in the Dubai branch cannot reach the SharePoint intranet over VPN since the firewall change on Monday',
  },
}

export const CustomLabel = {
  name: 'Custom label slot',
  render: () => ({
    components: { FlotoFormItemReadOnly },
    template: `
      <div style="width:320px">
        <FlotoFormItemReadOnly>
          <template #label><span class="inline-flex items-center gap-1"><MIcon name="lock" size="sm" /> Asset Tag</span></template>
          AST-00231
        </FlotoFormItemReadOnly>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoFormItemReadOnly')
