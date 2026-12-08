import FlotoServiceCategoryPicker from '@components/data-picker/_base-service-category-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a service-catalog category as a flat list (`GET /service_catalog/category`). For ticket categories (a tree) use the Category Picker.
 */
const meta = {
  title: 'App Components/Pickers/Service Category Picker',
  component: FlotoServiceCategoryPicker,
  decorators: [withPickerStores],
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
  render: renderPicker(FlotoServiceCategoryPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 1013 } }
export const Multiple = { args: { multiple: true, modelValue: [1012, 1014] } }
export const Disabled = { args: { disabled: true, modelValue: 1013 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('HR Services') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoServiceCategoryPicker')
