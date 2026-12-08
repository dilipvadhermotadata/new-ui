import FlotoApprovalStatusPicker from '@components/data-picker/_base-approval-status-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks an approval status from a fixed list (Not Requested, Pending, Approved, Rejected, Ignored, Pre-approved, Referred Back). No API call. Use `excludedStatus` to hide states that do not apply.
 */
const meta = {
  title: 'App Components/Pickers/Approval Status Picker',
  component: FlotoApprovalStatusPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    excludedStatus: {
      control: 'object',
      description: 'Lower-case keys to hide, e.g. ["ignored"].',
    },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true },
  render: renderPicker(FlotoApprovalStatusPicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 'approved' } }
export const Multiple = { args: { multiple: true, modelValue: ['pending', 'rejected'] } }
export const Disabled = { args: { disabled: true, modelValue: 'approved' } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Referred Back') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoApprovalStatusPicker')
