import FlotoRiskTypePicker from '@components/data-picker/_base-risk-type-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a change risk level; each option carries its colour dot. Options come from the risk-type store (`POST /change/risktype/search/byqual`).
 */
const meta = {
  title: 'App Components/Pickers/Risk Type Picker',
  component: FlotoRiskTypePicker,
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
  render: renderPicker(FlotoRiskTypePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 4 } }
export const Multiple = { args: { multiple: true, modelValue: [2, 3] } }
export const Disabled = { args: { disabled: true, modelValue: 4 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Critical') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoRiskTypePicker')
