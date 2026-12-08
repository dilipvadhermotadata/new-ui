import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoEstimatedTimePicker from '@components/data-picker/_base-estimated-time-picker.vue'
import { renderPicker } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

const HOUR = 3600 * 1000

/**
 * `FlotoEstimatedTimePicker` captures an effort estimate (hours by default) and
 * emits milliseconds. On detail pages it shows the formatted value and switches
 * to "number + unit" with ✓ / ✕ when clicked; with `asInput` it is a plain form
 * field. Use `allowedUnits` / `additionalUnits` to offer minutes or days.
 */
const meta = {
  title: 'App Components/Pickers/Estimated Time Picker',
  component: FlotoEstimatedTimePicker,
  argTypes: {
    modelValue: { control: 'number', description: 'Duration in milliseconds.' },
    asInput: { control: 'boolean', description: 'Always show the input (form field mode).' },
    disabled: { control: 'boolean' },
    min: { control: 'number' },
    max: { control: 'number' },
    precision: { control: 'number' },
    allowedUnits: { control: 'object' },
    additionalUnits: { control: 'object' },
    hideUnitSelection: { control: 'boolean' },
    timeUnit: { control: 'text' },
    trigger: { control: false, table: { category: 'Slots' } },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: 0 },
  render: renderPicker(FlotoEstimatedTimePicker, 280),
}
export default meta

export const Default = {}
export const Preselected = { name: 'Preselected (6 hours)', args: { modelValue: 6 * HOUR } }
export const AsInput = { args: { asInput: true, modelValue: 2 * HOUR } }
export const MultipleUnits = { args: { asInput: true, allowedUnits: ['minutes', 'hours', 'days'] } }
export const Disabled = { args: { asInput: true, disabled: true, modelValue: 3 * HOUR } }

/** Clicking the read view switches to the editable input. */
export const ClickToEdit = {
  args: { modelValue: 6 * HOUR },
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('.cursor-pointer'))
    await waitFor(() =>
      expect(
        canvasElement.querySelector('#estimated-time-picker-input, .ant-input-number input')
      ).toBeTruthy()
    )
    await waitFor(() => expect(within(canvasElement).getByText(/hours/i)).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoEstimatedTimePicker')
