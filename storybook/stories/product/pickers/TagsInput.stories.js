import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoTagsInput from '@components/data-picker/_base-tags-input.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { pressEnter } from '../../_shared/keys'
import { renderPicker, expectOption } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoTagsInput` is the form-field version of the tags control: chips and an
 * always-visible input in one bordered box; Enter adds the text, Backspace on
 * an empty input removes the last chip. Suggestions come from existing tags
 * (`GET /public/searchTags`). `compact` fits table cells / filters.
 * For a detail-sidebar list with a "+" button use Tags Picker.
 */
const meta = {
  title: 'App Components/Pickers/Tags Input',
  component: FlotoTagsInput,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Array of strings.' },
    type: { control: 'select', options: ['tag', 'email'] },
    title: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
    showHint: { control: 'boolean' },
    compact: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    rounded: { control: 'boolean' },
    variant: { control: 'text' },
    confirmBeforeRemove: { control: 'boolean' },
    autoCompleteSearch: { control: 'boolean' },
    maxVisible: { control: 'number' },
    maxItems: { control: 'number' },
    excludedValues: { control: 'object' },
    excludedMessage: { control: 'text' },
    getPopupContainer: { control: false },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: ['finance', 'vpn'] },
  render: renderPicker(FlotoTagsInput, 420),
}
export default meta

export const Default = {}
export const Empty = { args: { modelValue: [] } }
export const Compact = { args: { compact: true } }
export const MaxItems = {
  name: 'Limit (maxItems 3)',
  args: { maxItems: 3, modelValue: ['vpn', 'laptop', 'printer'] },
}
export const Disabled = { args: { disabled: true } }

/** Typing suggests existing tags; Enter adds a chip. */
export const TypeAndAdd = {
  play: async ({ canvasElement }) => {
    // Let the component finish loading, then type into the current input.
    await waitFor(() => expect(canvasElement.querySelector('input')).toBeTruthy())
    await new Promise((r) => setTimeout(r, 1000))
    const input = canvasElement.querySelector('input')
    await userEvent.type(input, 'netw')
    await expectOption('network', 6000)
    // Give the suggestion list time to catch up before Enter, as a person would;
    // an instant Enter can act on the stale "network" suggestion.
    await userEvent.type(input, 'ork-outage')
    await new Promise((r) => setTimeout(r, 800))
    await pressEnter(input)
    await waitFor(() => {
      const tag = [...canvasElement.querySelectorAll('.ant-tag')].find((n) => n.textContent.includes('network-outage'))
      expect(tag).toBeVisible()
    })
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTagsInput')
