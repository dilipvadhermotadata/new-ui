import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoDropdownTrigger from '@components/data-picker/picker-triggers/_base-picker-trigger.vue'
import FlotoPriorityPicker from '@components/data-picker/_base-priority-picker.vue'
import FlotoStatusPicker from '@components/data-picker/_base-status-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { expectOption } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoDropdownTrigger` is the labelled "icon + label + value" trigger used on
 * ticket detail headers and cards. It is not a picker on its own: pass it to a
 * picker's `#trigger` slot (`v-bind="slotData"` gives it `currentItem` and
 * `toggle`). The icon tile takes the selected option's colour. `compactView`
 * shrinks it to an icon with a tooltip (Kanban cards).
 */
const meta = {
  title: 'App Components/Pickers/Picker Trigger',
  component: FlotoDropdownTrigger,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    currentItem: { control: 'object', description: 'Selected option `{ name|text, color }`.' },
    lable: {
      control: 'text',
      description: 'Field label above the value (prop name is spelled `lable`).',
    },
    iconName: { control: 'text' },
    customIcon: {
      control: 'boolean',
      description: 'Use the product `CustomIcon` set for `iconName`.',
    },
    disabled: { control: 'boolean', description: 'Hides the arrow and the pointer cursor.' },
    type: { control: 'select', options: [undefined, 'secondary'] },
    useMargin: { control: 'boolean' },
    compactView: { control: 'boolean' },
    applyColorInCompactView: { control: 'boolean' },
    showLableInCompactView: { control: 'boolean' },
    required: { control: 'boolean', description: 'Adds the required marker to the label.' },
    toggle: { control: false },
    onColor: { action: 'color', table: { category: 'Events' } },
  },
  args: {
    currentItem: { name: 'High', color: '#F26B3A' },
    lable: 'Priority',
    iconName: 'priority',
    customIcon: true,
    toggle: () => {},
  },
  render: (args) => ({
    components: { FlotoDropdownTrigger },
    setup: () => ({ args }),
    template: '<div style="width:260px;display:flex"><FlotoDropdownTrigger v-bind="args" /></div>',
  }),
}
export default meta

export const Default = {}
export const Secondary = { args: { type: 'secondary' } }
export const Required = { args: { required: true, currentItem: {} } }
export const Disabled = { args: { disabled: true } }
export const Compact = {
  args: { compactView: true, applyColorInCompactView: true, showLableInCompactView: true },
}

/** The real usage: the trigger inside pickers' `#trigger` slot, as on a ticket header. */
export const InPickers = {
  render: () => ({
    components: { FlotoDropdownTrigger, FlotoPriorityPicker, FlotoStatusPicker },
    setup() {
      const priority = ref(3)
      const status = ref(2)
      return { priority, status }
    },
    template: `
      <div style="display:flex;gap:16px;width:560px">
        <FlotoStatusPicker v-model="status" module-name="request" data-testid="status">
          <template #trigger="slotData">
            <FlotoDropdownTrigger v-bind="slotData" lable="Status" icon-name="vector" custom-icon />
          </template>
        </FlotoStatusPicker>
        <FlotoPriorityPicker v-model="priority">
          <template #trigger="slotData">
            <FlotoDropdownTrigger v-bind="slotData" lable="Priority" icon-name="priority" custom-icon />
          </template>
        </FlotoPriorityPicker>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('In Progress')).toBeVisible())
    await userEvent.click(canvas.getByText('In Progress'))
    await expectOption('Resolved')
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDropdownTrigger')
