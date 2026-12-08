import FlotoCITypePicker from '@components/data-picker/_base-ci-type-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a CMDB configuration-item type from the CI-type tree (`GET /cmdb/citype`), rooted at `systemName` (default "Base CI").
 */
const meta = {
  title: 'App Components/Pickers/CI Type Picker',
  component: FlotoCITypePicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected node id (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    unassignedValue: { control: 'number' },
    systemName: { control: 'text', description: 'Root of the tree to show.' },
    displayIcon: { control: 'boolean' },
    mandatory: { control: 'boolean' },
    availableCiType: { control: 'object' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoCITypePicker, 300),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 1040 } }
export const Multiple = { args: { multiple: true, modelValue: [1040, 1041] } }
export const Disabled = { args: { disabled: true, modelValue: 1040 } }

/** Opens the tree and checks the mocked nodes are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Database') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoCITypePicker')
