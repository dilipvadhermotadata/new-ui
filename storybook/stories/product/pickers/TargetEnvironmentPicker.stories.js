import FlotoTargetEnvironmentPicker from '@components/data-picker/_base-target-environment-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks the environment a change targets. Searches the server as you type (`POST /change/targetenvironment/search/byqual`). Renders as an input.
 */
const meta = {
  title: 'App Components/Pickers/Target Environment Picker',
  component: FlotoTargetEnvironmentPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    validateArchivedValue: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoTargetEnvironmentPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 3 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 4] } }
export const Disabled = { args: { disabled: true, modelValue: 3 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Staging') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTargetEnvironmentPicker')
