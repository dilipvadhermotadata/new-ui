import { expect, userEvent, waitFor } from 'storybook/test'
import FlotoDatePicker from '@components/data-picker/_base-date-picker.vue'
import { renderPicker } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

const DAY = 24 * 3600 * 1000
const NOW = new Date('2026-12-04T10:30:00').getTime()

const visiblePopup = (selector) =>
  [...document.querySelectorAll(selector)].find(
    (el) => el.offsetParent !== null && !el.className.includes('hidden')
  )

/**
 * `FlotoDatePicker` picks a date (and time, by default) in the signed-in
 * user's time zone and emits epoch milliseconds. Typing a date is allowed
 * (`inputReadOnly` turns it off). Use `showTime: false` for date-only fields,
 * `minDate`/`maxDate` to bound the range, and `appendToBody: false` inside a
 * popover so the calendar does not close its host. For times of day use the
 * Time Picker; for durations use Day/Time or Estimated Time.
 */
const meta = {
  title: 'App Components/Pickers/Date Picker',
  component: FlotoDatePicker,
  argTypes: {
    modelValue: { control: 'date', description: 'Epoch milliseconds.' },
    showTime: { control: 'boolean' },
    inputReadOnly: { control: 'boolean', description: 'Disable typing; calendar only.' },
    placeholder: { control: 'text' },
    minDate: { control: 'date' },
    maxDate: { control: 'date' },
    endOfDay: { control: 'boolean', description: 'Snap a picked date to 23:59:59.' },
    appendToBody: { control: 'boolean' },
    disabled: { control: 'boolean' },
    disabledTime: { control: false },
    getPopupContainer: { control: false },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', table: { category: 'Events' } },
  },
  args: { showTime: true },
  render: renderPicker(FlotoDatePicker, 260),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: NOW } }
export const DateOnly = { args: { showTime: false, modelValue: NOW } }
export const Disabled = { args: { disabled: true, modelValue: NOW } }
export const MinMaxRange = {
  name: 'Bounded range (next 7 days)',
  args: { minDate: NOW, maxDate: NOW + 7 * DAY, showTime: false },
}

/** Clicking the field opens the calendar popup (rendered in document.body). */
// The product's calendar popup is .mx-datepicker-popup (it used Ant's picker before).
export const OpenCalendar = {
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('input'))
    await waitFor(() => expect(visiblePopup('.mx-datepicker-popup, .ant-picker-dropdown')).toBeTruthy())
    await waitFor(() =>
      expect(
        visiblePopup('.mx-datepicker-popup, .ant-picker-dropdown').querySelectorAll('td.cell, .ant-picker-cell').length
      ).toBeGreaterThan(27)
    )
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDatePicker', {
  only: ['showTime', 'allowClear', 'endOfDay', 'asInput', 'disabled'],
})
