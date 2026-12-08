import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoPriorityPicker from '@components/data-picker/_base-priority-picker.vue'
import { PRIORITIES } from '@sb/fixtures'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a ticket priority. Options load from `/priority/list` (mocked here with
 * the shared `PRIORITIES` fixture) and render through `FlotoDropdownPicker`.
 */
const meta = {
  title: 'App Components/Pickers/Priority Picker',
  component: FlotoPriorityPicker,
  argTypes: {
    modelValue: { control: 'select', options: [undefined, ...PRIORITIES.map((p) => p.id)] },
    'onUpdate:modelValue': { action: 'update:model-value', table: { category: 'Events' } },
  },
  args: { multiple: false, mandatory: false },
  render: (args) => ({
    components: { FlotoPriorityPicker },
    setup() {
      const value = ref(args.modelValue)
      return { args, value }
    },
    template: '<div style="width:260px"><FlotoPriorityPicker v-bind="args" v-model="value" /></div>',
  }),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 3 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 2] } }
export const Mandatory = { args: { mandatory: true } }

/** Server returned nothing: the picker renders with no options. */
export const Empty = {
  parameters: { mockApi: [{ url: /\/priority\//, response: { objectList: [] } }] },
}

export const OpenAndSelect = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = await canvas.findByRole('button').catch(() => canvasElement.querySelector('.ant-dropdown-trigger, [role="combobox"], .dropdown-trigger') )
    await userEvent.click(trigger)
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('High')).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoPriorityPicker')
