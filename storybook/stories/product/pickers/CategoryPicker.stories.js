import FlotoCategoryPicker from '@components/data-picker/_base-category-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a ticket category from a tree (`GET /<module>/category`). By default only leaf categories are selectable (hierarchy config, `GET /category/hierarchyManagement`); `fullPath` shows the path under the trigger. For service-catalog categories use the Service Category Picker.
 */
const meta = {
  title: 'App Components/Pickers/Category Picker',
  component: FlotoCategoryPicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected node id (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    unassignedValue: { control: 'number' },
    moduleName: {
      control: 'select',
      options: ['request', 'problem', 'change', 'release', 'asset'],
    },
    onlyLeafNodeSelectable: { control: 'boolean' },
    fullPath: { control: 'boolean', description: 'Show the full category path below the trigger.' },
    suggestedValue: {
      control: 'number',
      description: 'AI-suggested category, shown as a blinking hint.',
    },
    validateArchivedValue: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { moduleName: 'request' },
  render: renderPicker(FlotoCategoryPicker, 300),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 1002 } }
export const Multiple = { args: { multiple: true, modelValue: [1002, 1009] } }
export const Disabled = { args: { disabled: true, modelValue: 1002 } }
export const WithFullPath = { args: { modelValue: 1009, fullPath: true } }

/** Opens the tree and checks the mocked nodes are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Hardware') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoCategoryPicker')
