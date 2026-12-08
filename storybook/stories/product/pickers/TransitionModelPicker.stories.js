import FlotoTransitionModelPicker from '@components/data-picker/_base-transition-model-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a transition (change) model for a module (`POST /transitionModel/search/byqual`). Optionally scoped to a service catalog via `serviceCatalogId`.
 */
const meta = {
  title: 'App Components/Pickers/Transition Model Picker',
  component: FlotoTransitionModelPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    moduleName: { control: 'select', options: ['change', 'release', 'request'] },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true, moduleName: 'change' },
  render: renderPicker(FlotoTransitionModelPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Release Model') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTransitionModelPicker')
