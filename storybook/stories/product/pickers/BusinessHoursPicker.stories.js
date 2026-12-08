import FlotoBusinessHourPicker from '@components/data-picker/_base-business-hours-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks an SLA business-hours calendar. Loads enabled calendars from `GET /bizHour`. Renders as an input and is searchable by default.
 */
const meta = {
  title: 'App Components/Pickers/Business Hours Picker',
  component: FlotoBusinessHourPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    asInput: { control: 'boolean' },
    searchable: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoBusinessHourPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 2] } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('India Office Hours') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoBusinessHourPicker')
