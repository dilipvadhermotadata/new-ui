import FlotoRolePicker from '@components/data-picker/_base-role-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a user role. Loads roles from `POST /role/search/byqual`; pass `roles` to supply them yourself. With `mandatory` the default role is selected.
 */
const meta = {
  title: 'App Components/Pickers/Role Picker',
  component: FlotoRolePicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    isRequester: { control: 'boolean', description: 'Load requester roles.' },
    keepUnassigned: { control: 'boolean', description: 'Prepend a "Default" option.' },
    mandatory: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoRolePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [2, 3] } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Change Manager') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoRolePicker')
