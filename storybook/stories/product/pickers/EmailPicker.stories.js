import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoEmailPicker from '@components/data-picker/_base-email-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, expectOption } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoEmailPicker` is the "To : / Cc :" recipient field of the reply and
 * notification composers. Each address becomes a removable chip; typing
 * suggests known users (`POST /requester/search/email`) and any valid address is
 * accepted on Enter, Tab or blur. `ccEmail` renders the Cc row. For non-email
 * free-text chips use Tags Input.
 */
const meta = {
  title: 'App Components/Pickers/Email Picker',
  component: FlotoEmailPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Array of email addresses.' },
    ccEmail: { control: 'boolean', description: 'Render as the Cc row (no "cc" toggle).' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    variant: { control: 'text', description: 'Chip variant.' },
    confirmBeforeRemove: { control: 'boolean' },
    size: { control: 'select', options: ['small', 'default', 'large'] },
    rules: { control: 'object' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    'onToggle-cc': { action: 'toggle-cc', table: { category: 'Events' } },
  },
  args: { modelValue: [] },
  render: renderPicker(FlotoEmailPicker, 480),
}
export default meta

export const Default = {}
export const Preselected = {
  args: { modelValue: ['priya.nair@example.com', 'it-helpdesk@example.com'] },
}
export const CcRow = { args: { ccEmail: true, modelValue: ['finance.manager@example.com'] } }
export const Disabled = { args: { disabled: true, modelValue: ['priya.nair@example.com'] } }

/** Typing suggests matching users from the directory. */
export const SearchAndSee = {
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('.email-input-wrapper input')
    await expect(input).toBeTruthy()
    await userEvent.type(input, 'kenji')
    await expectOption(/Kenji Tanaka/, 6000)
    await waitFor(() => expect(within(canvasElement).getByText(/To :/)).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoEmailPicker')
