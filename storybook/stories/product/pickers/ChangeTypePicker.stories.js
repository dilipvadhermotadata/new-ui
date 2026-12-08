import FlotoChangeTypePicker from '@components/data-picker/_base-change-type-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a change type (Standard, Normal, Emergency …). Options come from the change-type store (`POST /change/changetype/search/byqual`). With `mandatory` it selects the first option.
 */
const meta = {
  title: 'App Components/Pickers/Change Type Picker',
  component: FlotoChangeTypePicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    mandatory: { control: 'boolean' },
    searchable: { control: 'boolean' },
    validateArchivedValue: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoChangeTypePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 3 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 2] } }
export const Disabled = { args: { disabled: true, modelValue: 3 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Emergency') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoChangeTypePicker')
