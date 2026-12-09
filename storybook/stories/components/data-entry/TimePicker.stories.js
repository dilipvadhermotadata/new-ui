import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MTimePicker from '@ui/components/Datepicker/Timepicker.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Picks a time of day (business hours, shift start, maintenance window). Not
 * `v-model`: pass `value` (a string in `format`, a timestamp, a Date or a
 * moment) and listen to `change(formattedString, moment)`. For a date, or a
 * date + time, use `MDatePicker`.
 */
const meta = {
  title: 'Components/TimePicker',
  component: MTimePicker,
  argTypes: {
    value: { control: 'text', description: 'Current time — a string in `format`, timestamp, Date or moment.' },
    format: { control: 'select', options: ['hh:mm A', 'HH:mm', 'HH:mm:ss', 'hh:mm:ss A'], description: 'Moment format of the value and input.' },
    use12Hours: { control: 'boolean', description: 'AM/PM columns in the panel.' },
    placeholder: { control: 'text' },
    allowClear: { control: 'boolean' },
    editable: { control: 'boolean', description: 'Allow typing the time into a masked input.' },
    disabled: { control: 'boolean' },
    autoFocus: { control: 'boolean' },
    disabledHours: { control: false, description: '`() => number[]` — hours that cannot be picked.' },
    disabledMinutes: { control: false, description: '`(hour) => number[]` — minutes that cannot be picked.' },
    defaultValue: { control: false },
    onChange: { action: 'change', description: '`(formatted, moment)`; `(undefined, undefined)` when cleared.', table: { category: 'Events' } },
    'onInput-error': { action: 'input-error', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
  },
  args: {
    value: '09:30 AM',
    format: 'hh:mm A',
    use12Hours: true,
    placeholder: 'Select...',
    allowClear: true,
    editable: false,
    disabled: false,
    onChange: fn(),
  },
  render: (args) => ({
    components: { MTimePicker },
    setup() {
      const value = ref(args.value)
      const onChange = (v, m) => {
        value.value = v
        args.onChange?.(v, m)
      }
      return { args, value, onChange }
    },
    template: `
      <div style="width:220px">
        <MTimePicker v-bind="args" :value="value" @change="onChange" />
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** MTimePicker formats and states, with product usage. */
export const TwentyFourHour = { args: { value: '18:00', format: 'HH:mm', use12Hours: false } }

export const WithSeconds = { args: { value: '23:59:59', format: 'HH:mm:ss', use12Hours: false } }

export const Empty = { args: { value: undefined, placeholder: 'Shift start' } }

export const Disabled = { args: { disabled: true } }

/** Business hours only: hours before 9 and after 18 are disabled. */
export const BusinessHoursOnly = {
  args: {
    value: undefined,
    format: 'HH:mm',
    use12Hours: false,
    placeholder: 'Between 09:00 and 18:00',
    disabledHours: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 19, 20, 21, 22, 23],
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'))
    await waitFor(() => expect(document.querySelector('.mx-datepicker-popup')).toBeTruthy())
    const disabled = document.querySelectorAll('.mx-datepicker-popup .mx-time-column:first-child .mx-time-item.disabled')
    await expect(disabled.length).toBeGreaterThan(0)
  },
}

/** Typed entry: digits fill the hour and minute sections, Enter commits. */
export const TypedInput = {
  args: { value: undefined, editable: true, format: 'HH:mm', use12Hours: false, placeholder: 'HH:mm' },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('combobox')
    await userEvent.click(input)
    await userEvent.keyboard('1445')
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(input).toHaveValue('14:45'))
    await expect(args.onChange).toHaveBeenCalledWith('14:45', expect.anything())
  },
}

/** Opening the panel and clicking an hour emits `change`. */
export const OpenAndPick = {
  args: { value: '09:00', format: 'HH:mm', use12Hours: false },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('combobox')
    await userEvent.click(input)
    await waitFor(() => expect(document.querySelector('.mx-datepicker-popup .mx-time-item')).toBeTruthy())
    const hours = document.querySelectorAll('.mx-datepicker-popup .mx-time-column:first-child .mx-time-item')
    await userEvent.click(hours[11])
    await waitFor(() => expect(args.onChange).toHaveBeenCalled())
    await waitFor(() => expect(input).toHaveValue('11:00'))
  },
}

export const AllVariants = allVariants({
  component: MTimePicker,
  name: 'MTimePicker',
  base: { value: '18:00' },
  wrap: width(160),
  sections: [
    section('MTimePicker', 'format', ['hh:mm A', 'HH:mm', 'HH:mm:ss'], {
      default: 'hh:mm A',
      itemProps: (v) => ({ format: v, use12Hours: v === 'hh:mm A' }),
    }),
    section('MTimePicker', 'use12Hours', [true, false], { default: true, itemProps: (v) => ({ use12Hours: v, format: v ? 'hh:mm A' : 'HH:mm' }) }),
    section('MTimePicker', 'size', ['small', 'middle', 'large'], { default: 'middle' }),
    section('MTimePicker', 'allowClear', [true, false], { default: true }),
    section('MTimePicker', 'editable', [false, true], { default: false }),
    section('MTimePicker', 'disabled', [false, true], { default: false }),
  ],
})
