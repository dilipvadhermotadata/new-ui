import FlotoBusinessServicePicker from '@components/data-picker/_base-business-service-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a business service. Reads the business-service store (`POST /businessservice/search/byqual`); archived saved values are fetched separately and shown disabled.
 */
const meta = {
  title: 'App Components/Pickers/Business Service Picker',
  component: FlotoBusinessServicePicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    searchable: { control: 'boolean' },
    validateArchivedValue: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoBusinessServicePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 4] } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Payroll') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoBusinessServicePicker')
