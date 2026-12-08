import { expect, userEvent, waitFor } from 'storybook/test'
import FlotoTimePicker from '@components/data-picker/_base-time-picker.vue'
import { renderPicker } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

const visiblePopup = (selector) =>
  [...document.querySelectorAll(selector)].find(
    (el) => el.offsetParent !== null && !el.className.includes('hidden')
  )

/**
 * `FlotoTimePicker` picks a time of day (e.g. business-hour start/end) through
 * the UI library's `MTimePicker`, in the organisation's time format. Typing is
 * allowed unless `inputReadOnly`. Other `MTimePicker` props (`format`,
 * `minuteStep`, `disabled` …) pass straight through. For a full timestamp use
 * the Date Picker.
 */
const meta = {
  title: 'App Components/Pickers/Time Picker',
  component: FlotoTimePicker,
  argTypes: {
    modelValue: { control: 'text', description: 'Time value (string, epoch ms or moment).' },
    inputReadOnly: { control: 'boolean' },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', table: { category: 'Events' } },
  },
  render: renderPicker(FlotoTimePicker, 200),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: new Date('2026-12-04T09:30:00').getTime() } }
export const Disabled = {
  args: { disabled: true, modelValue: new Date('2026-12-04T18:00:00').getTime() },
}
export const ReadOnlyInput = { args: { inputReadOnly: true } }

/** Clicking the field opens the hour/minute columns. */
// The product's time popup is .mx-datepicker-popup (it used Ant's picker before).
export const OpenTimeColumns = {
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('input'))
    await waitFor(() => expect(visiblePopup('.mx-datepicker-popup, .ant-picker-dropdown')).toBeTruthy())
    await waitFor(() =>
      expect(
        visiblePopup('.mx-datepicker-popup, .ant-picker-dropdown').querySelectorAll('.mx-time-item, .ant-picker-time-panel-cell').length
      ).toBeGreaterThan(23)
    )
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTimePicker')
