import FlotoLocationPicker from '@components/data-picker/_base-location-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a location from the site tree (`GET /location`), e.g. country → office. Leaf-only selection follows the hierarchy config (`GET /location/hierarchyManagement`).
 */
const meta = {
  title: 'App Components/Pickers/Location Picker',
  component: FlotoLocationPicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected node id (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    unassignedValue: { control: 'number' },
    onlyLeafNodeSelectable: { control: 'boolean' },
    validateArchivedValue: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoLocationPicker, 300),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 1026 } }
export const Multiple = { args: { multiple: true, modelValue: [1023, 1030] } }
export const Disabled = { args: { disabled: true, modelValue: 1026 } }

/** Opens the tree and checks the mocked nodes are listed. */
export const OpenAndSeeOptions = { play: openAndSee('India') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoLocationPicker')
