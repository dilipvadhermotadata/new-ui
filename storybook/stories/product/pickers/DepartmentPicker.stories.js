import FlotoDepartmentPicker from '@components/data-picker/_base-department-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a department from the organisation tree (`GET /department`). Only leaf departments are selectable unless the hierarchy config (`GET /department/hierarchyManagement`) allows parents.
 */
const meta = {
  title: 'App Components/Pickers/Department Picker',
  component: FlotoDepartmentPicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected node id (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    unassignedValue: { control: 'number' },
    onlyLeafNodeSelectable: { control: 'boolean' },
    fullPath: { control: 'boolean' },
    validateArchivedValue: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoDepartmentPicker, 300),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 1019 } }
export const Multiple = { args: { multiple: true, modelValue: [1017, 1019] } }
export const Disabled = { args: { disabled: true, modelValue: 1019 } }
export const WithFullPath = { args: { modelValue: 1017, fullPath: true } }

/** Opens the tree and checks the mocked nodes are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Human Resources') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDepartmentPicker')
