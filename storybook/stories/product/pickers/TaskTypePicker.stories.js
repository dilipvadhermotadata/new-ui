import FlotoTaskTypePicker from '@components/data-picker/_base-task-type-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a task type. Options come from the task store (`POST /tasktype/search/byqual`). With `mandatory` it defaults to "Implementation".
 */
const meta = {
  title: 'App Components/Pickers/Task Type Picker',
  component: FlotoTaskTypePicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    mandatory: { control: 'boolean' },
    excludedTypes: { control: 'object' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoTaskTypePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 3 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 2] } }
export const Disabled = { args: { disabled: true, modelValue: 3 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Deployment') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTaskTypePicker')
