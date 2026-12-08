import FlotoRequesterPicker from '@components/data-picker/_base-requester-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openTypeAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a requester. Searches the server (`POST /requester/search/byqual`) when opened and as you type; supports multiple selection and an advanced-search drawer.
 */
const meta = {
  title: 'App Components/Pickers/Requester Picker',
  component: FlotoRequesterPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    immediateSearch: { control: 'boolean' },
    keepUnassigned: { control: 'boolean' },
    groupId: { control: 'number' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoRequesterPicker, 320),
}
export default meta

export const Default = {}
export const Disabled = { args: { disabled: true } }

/** Opens the picker and checks the mocked options are listed. */
// The picker searches only after 2 typed characters, so type first.
export const OpenAndSeeOptions = { play: openTypeAndSee('emm', 'Emma Wilson') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoRequesterPicker')
