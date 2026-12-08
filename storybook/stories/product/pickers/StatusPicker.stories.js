import FlotoStatusPicker from '@components/data-picker/_base-status-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a ticket status for a module (`moduleName`). Reads the status store (`GET /<module>/status/list`). Supports `excludedStatus`, `allowedStatus` and a `stage` filter.
 */
const meta = {
  title: 'App Components/Pickers/Status Picker',
  component: FlotoStatusPicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    moduleName: { control: 'select', options: ['request', 'problem', 'change', 'release', 'task'] },
    mandatory: { control: 'boolean' },
    excludedStatus: { control: 'object' },
    allowedStatus: { control: 'object' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true, moduleName: 'request' },
  render: renderPicker(FlotoStatusPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 3] } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Resolved') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoStatusPicker')
