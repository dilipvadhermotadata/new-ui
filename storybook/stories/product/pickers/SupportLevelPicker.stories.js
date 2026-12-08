import FlotoSupportLevelPicker from '@components/data-picker/_base-support-level-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a support tier (Tier 0–4) from a fixed list. No API call.
 */
const meta = {
  title: 'App Components/Pickers/Support Level Picker',
  component: FlotoSupportLevelPicker,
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
  render: renderPicker(FlotoSupportLevelPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 'tier2' } }
export const Multiple = { args: { multiple: true, modelValue: ['tier1', 'tier3'] } }
export const Disabled = { args: { disabled: true, modelValue: 'tier2' } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Tier 4') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoSupportLevelPicker')
