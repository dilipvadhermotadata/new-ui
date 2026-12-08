import FlotoUCResponseEscalationLevelPicker from '@components/data-picker/_base-uc-response-escalation-level-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks an underpinning-contract response escalation level (Level 1–5). Fixed list, no API call.
 */
const meta = {
  title: 'App Components/Pickers/UC Response Escalation Level Picker',
  component: FlotoUCResponseEscalationLevelPicker,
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
  render: renderPicker(FlotoUCResponseEscalationLevelPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 'level_2_violated' } }
export const Multiple = {
  args: { multiple: true, modelValue: ['level_1_violated', 'level_3_violated'] },
}
export const Disabled = { args: { disabled: true, modelValue: 'level_2_violated' } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Level 5') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoUCResponseEscalationLevelPicker')
