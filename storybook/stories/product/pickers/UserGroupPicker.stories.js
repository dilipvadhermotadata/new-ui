import FlotoUserGroupPicker from '@components/data-picker/_base-user-group-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks any user group (technician or requester). Options come from the user-group store (`GET /group/list`).
 */
const meta = {
  title: 'App Components/Pickers/User Group Picker',
  component: FlotoUserGroupPicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    mandatorySelection: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoUserGroupPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 3] } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Finance Users') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoUserGroupPicker')
