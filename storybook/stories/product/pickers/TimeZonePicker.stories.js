import FlotoTimeZonePicker from '@components/data-picker/_base-time-zone-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a time zone. Reads the time-zone store (`GET /public/supported/timezones`). When `disabled` or `onlyText` it renders the label as plain text.
 */
const meta = {
  title: 'App Components/Pickers/Time Zone Picker',
  component: FlotoTimeZonePicker,
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    onlyText: { control: 'boolean' },
    usePicker: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {},
  render: renderPicker(FlotoTimeZonePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 'Asia/Kolkata' } }
export const Multiple = { args: { multiple: true, modelValue: ['Asia/Dubai', 'Europe/London'] } }
export const Disabled = { args: { disabled: true, modelValue: 'Asia/Kolkata' } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('(GMT+09:00) Japan Standard Time') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTimeZonePicker')
