import FlotoProjectTypePicker from '@components/data-picker/_base-project-type-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a project type. Options come from the project-type store (`POST /project/projecttype/search/byqual`).
 */
const meta = {
  title: 'App Components/Pickers/Project Type Picker',
  component: FlotoProjectTypePicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoProjectTypePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 3 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 2] } }
export const Disabled = { args: { disabled: true, modelValue: 3 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Office Move') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoProjectTypePicker')
