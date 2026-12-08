import FlotoAnnouncementPicker from '@components/data-picker/_base-announcement-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks an announcement. Searches the server as you type (`POST /announcement/info/search/byqual`) and resolves a saved id on first load so the trigger never shows a blank label.
 */
const meta = {
  title: 'App Components/Pickers/Announcement Picker',
  component: FlotoAnnouncementPicker,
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
  render: renderPicker(FlotoAnnouncementPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Multiple = { args: { multiple: true, modelValue: [1, 3] } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('New VPN client rollout') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoAnnouncementPicker')
