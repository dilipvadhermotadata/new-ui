import FlotoAssetTypePicker from '@components/data-picker/_base-asset-type-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks an asset type from the asset-type tree (`GET /asset/assettype`), rooted at `systemName` (default "Hardware"). Shows each type's icon. Requires the Asset module to be licensed.
 */
const meta = {
  title: 'App Components/Pickers/Asset Type Picker',
  component: FlotoAssetTypePicker,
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
    availableAssetType: { control: 'object', description: 'Restrict to these system names / ids.' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoAssetTypePicker, 300),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 1033 } }
export const Multiple = { args: { multiple: true, modelValue: [1033, 1035] } }
export const Disabled = { args: { disabled: true, modelValue: 1033 } }

/** Opens the tree and checks the mocked nodes are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Computer') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoAssetTypePicker', {
  // usePrefixIcon with nothing selected crashes the picker (item is undefined in
  // the trigger-prefix slot) — a product bug, so it is left out of the sheet.
  skip: ['usePrefixIcon'],
})
