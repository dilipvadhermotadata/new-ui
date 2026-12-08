import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoTagsPicker from '@components/data-picker/_base-tags-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, expectOption } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoTagsPicker` shows a ticket's tags as chips with a "+" button that opens
 * an inline input with suggestions from existing tags (`GET /public/searchTags`).
 * Used in detail sidebars. `type: 'email'` turns it into an email list; `maxVisible`
 * collapses extra chips into "+N". For an always-visible input in a form, use Tags Input.
 */
const meta = {
  title: 'App Components/Pickers/Tags Picker',
  component: FlotoTagsPicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Array of tag strings.' },
    type: { control: 'select', options: ['tag', 'email', 'sms'] },
    title: { control: 'text', description: 'Noun used in labels ("Add Tag").' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    preview: { control: 'boolean' },
    showEmpty: { control: 'boolean', description: 'Show "---" when disabled and empty.' },
    rounded: { control: 'boolean' },
    variant: { control: 'text' },
    confirmBeforeRemove: { control: 'boolean' },
    autoCompleteSearch: { control: 'boolean' },
    alwaysTextMode: { control: 'boolean' },
    linkAddButton: { control: 'boolean', description: '"+ Add tag" link instead of the pill.' },
    maxVisible: { control: 'number' },
    maxItems: { control: 'number' },
    required: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: ['vpn', 'laptop'] },
  render: renderPicker(FlotoTagsPicker, 420),
}
export default meta

export const Default = {}
export const Empty = { args: { modelValue: [] } }
export const Collapsed = {
  name: 'Many tags (maxVisible 3)',
  args: {
    maxVisible: 3,
    modelValue: ['vpn', 'laptop', 'outlook', 'printer', 'onboarding', 'finance'],
  },
}
export const LinkAddButton = { args: { linkAddButton: true } }
export const Disabled = { args: { disabled: true, showEmpty: true } }

/** "+" opens the input; typing suggests existing tags. */
export const AddWithSuggestions = {
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('.add-tag-button'))
    let input
    await waitFor(() => {
      input = canvasElement.querySelector('.tags-picker-autocomplete input')
      expect(input).toBeTruthy()
    })
    await userEvent.type(input, 'out')
    await expectOption('outlook', 6000)
    await waitFor(() => expect(within(canvasElement).getByText('vpn')).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTagsPicker')
