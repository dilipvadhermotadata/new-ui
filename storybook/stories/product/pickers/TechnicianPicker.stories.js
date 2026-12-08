import FlotoTechnicianPicker from '@components/data-picker/_base-technician-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a technician (with avatar). Reads the technician store (`GET /technician/list`) plus `/technician/active/list` for availability. Supports group scoping (`groupId`), `excludeIds` and an advanced-search drawer.
 */
const meta = {
  title: 'App Components/Pickers/Technician Picker',
  component: FlotoTechnicianPicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    groupId: { control: 'number' },
    showAvatar: { control: 'boolean' },
    showLoadIndicator: { control: 'boolean' },
    keepUnassigned: { control: 'boolean' },
    excludeIds: { control: 'object' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoTechnicianPicker, 340),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 101 } }
export const Multiple = { args: { multiple: true, modelValue: [100, 102] } }
export const Disabled = { args: { disabled: true, modelValue: 101 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Kenji Tanaka') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTechnicianPicker', {
  only: ['asInput', 'disabled', 'multiple', 'mandatorySelection', 'showLoadIndicator', 'changeTechnicianOnGroupChange', 'keepUnassigned', 'showAvatar'],
})
