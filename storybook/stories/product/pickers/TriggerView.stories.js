import { expect, within, waitFor } from 'storybook/test'
import FlotoTriggerView from '@components/data-picker/picker-triggers/_base-trigger-view.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `TriggerView` is the read-only twin of the Picker Trigger: the same
 * "icon + label + value" layout for a field that cannot be changed (no arrow,
 * no click). Use it next to Picker Triggers on a detail header so read-only
 * fields line up; use the Picker Trigger when the value is editable.
 */
const meta = {
  title: 'App Components/Pickers/Trigger View',
  component: FlotoTriggerView,
  argTypes: {
    lable: { control: 'text', description: 'Field label (prop name is spelled `lable`).' },
    value: { control: 'text' },
    iconName: { control: 'text' },
    customIcon: { control: 'boolean' },
    type: { control: 'select', options: [undefined, 'secondary'] },
    lableSlot: { name: 'lable', control: false, table: { category: 'Slots' } },
    valueSlot: { name: 'value', control: false, table: { category: 'Slots' } },
  },
  args: { lable: 'Requester', value: 'Priya Nair', iconName: 'user' },
  render: (args) => ({
    components: { FlotoTriggerView },
    setup: () => ({ args }),
    template: '<div style="width:260px;display:flex"><FlotoTriggerView v-bind="args" /></div>',
  }),
}
export default meta

export const Default = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('Requester')).toBeVisible())
    await waitFor(() => expect(canvas.getByText('Priya Nair')).toBeVisible())
  },
}
export const Secondary = { args: { type: 'secondary' } }
export const WithoutIcon = { args: { iconName: undefined } }
export const LongValue = {
  args: {
    lable: 'Department',
    value: 'Information Technology — Infrastructure & Cloud Operations',
  },
}
export const CustomValueSlot = {
  render: (args) => ({
    components: { FlotoTriggerView },
    setup: () => ({ args }),
    template: `
      <div style="width:260px;display:flex">
        <FlotoTriggerView v-bind="args" lable="Due By">
          <template #value><span class="text-secondary-red">Overdue by 2 hours</span></template>
        </FlotoTriggerView>
      </div>`,
  }),
  args: { iconName: 'clock' },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTriggerView')
