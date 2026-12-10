import { rulesStory } from '../../_proposed/RulesView'
import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MDatePicker from '@ui/components/Datepicker/Datepicker.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

// Fixed dates keep screenshots stable: 4 Dec 2026, 10:30.
const BASE = new Date(2026, 11, 4, 10, 30).getTime()
const DAY = 24 * 60 * 60 * 1000

/**
 * Picks a single date, or a date and time (the default — `showTime` is on unless
 * set to `false`). Built on `vue-datepicker-next`; the value is a **millisecond
 * timestamp** (`v-model`). The panel commits only on **OK** / **Now**; closing it
 * any other way reverts. Range selection is not supported — use two pickers
 * (Start / End) with `minDate` / `maxDate`. For time only, use `MTimePicker`.
 * In product screens use `FlotoDatePicker`, which adds the user's timezone and
 * date format on top of this component.
 */
const meta = {
  title: 'Components/DatePicker',
  component: MDatePicker,
  argTypes: {
    modelValue: { control: 'date', description: 'Selected value as a millisecond timestamp (`v-model`).' },
    showTime: {
      control: 'boolean',
      description: 'Date + time when truthy (default `{ use12Hours: false, format: "HH:mm" }`); `false` for date only.',
    },
    format: { control: 'text', description: 'Moment display format. Default `DD/MM/YYYY hh:mm A` (date-time) or `DD/MM/YYYY`.' },
    dateFormat: { control: 'text', description: 'Overrides `format` when set.' },
    titleFormat: { control: 'text', description: 'Date-only format for day tooltips, time-panel header and screen-reader labels.' },
    timeFormat: { control: 'text', description: 'A format containing `A`/`a` (or `{ use12Hours: true }`) switches the time panel to 12h.' },
    placeholder: { control: 'text' },
    minDate: { control: 'date', description: 'Days before this are disabled.' },
    maxDate: { control: 'date', description: 'Days after this are disabled.' },
    disabledTime: { control: false, description: '`(date) => boolean` — disable specific times.' },
    defaultValue: { control: false, description: 'Date the panel opens on when there is no value.' },
    defaultPickerValue: { control: false, description: 'What **Now** means (the product passes "now" in the user timezone).' },
    allowClear: { control: 'boolean', description: 'Show the clear (×) icon on hover.' },
    editable: { control: 'boolean', description: 'Allow typing the date into a masked, sectioned input.' },
    disabled: { control: 'boolean' },
    getPopupContainer: { control: false },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', description: '`(timestamp, Date)` after OK / Now / clear.', table: { category: 'Events' } },
    'onInput-error': { action: 'input-error', description: 'Typed text could not be parsed.', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    dateRender: { control: false, description: '`{ current, today }` — custom day cell.', table: { category: 'Slots' } },
  },
  args: {
    modelValue: undefined,
    showTime: false,
    placeholder: 'Select...',
    allowClear: true,
    editable: false,
    disabled: false,
    titleFormat: 'YYYY-MM-DD',
    'onUpdate:modelValue': fn(),
    onChange: fn(),
  },
  render: (args) => ({
    components: { MDatePicker },
    setup() {
      const value = ref(args.modelValue)
      return { args, value }
    },
    template: `
      <div style="width:280px">
        <MDatePicker v-bind="args" v-model="value" />
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** MDatePicker modes and states. The product renders it in one place; screens use FlotoDatePicker. */
export const DateOnly = { args: { modelValue: BASE } }

export const DateTime = {
  args: { showTime: true, modelValue: BASE },
}

export const Formats = {
  render: () => ({
    components: { MDatePicker },
    setup: () => ({ value: ref(BASE) }),
    template: `
      <div class="sb-col" style="width:280px">
        <div class="sb-label">DD/MM/YYYY (default)</div>
        <MDatePicker v-model="value" :show-time="false" />
        <div class="sb-label">MMM DD, YYYY</div>
        <MDatePicker v-model="value" :show-time="false" format="MMM DD, YYYY" />
        <div class="sb-label">YYYY-MM-DD HH:mm (24h)</div>
        <MDatePicker v-model="value" format="YYYY-MM-DD HH:mm" />
        <div class="sb-label">DD/MM/YYYY hh:mm A (12h)</div>
        <MDatePicker v-model="value" format="DD/MM/YYYY hh:mm A" time-format="hh:mm A" />
      </div>`,
  }),
}

/** Due-by date: only the next 14 days can be picked. */
export const MinMaxDates = {
  args: { modelValue: BASE, minDate: BASE, maxDate: BASE + 14 * DAY, placeholder: 'Due by' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'))
    await waitFor(() => expect(document.querySelector('.mx-datepicker-popup')).toBeTruthy())
    const before = document.querySelector('td[title="2026-12-01"]')
    const inRange = document.querySelector('td[title="2026-12-10"]')
    await expect(before.className).toMatch(/disabled/)
    await expect(inRange.className).not.toMatch(/disabled/)
  },
}

/** Typed entry: focus shows the format as a mask; digits fill day, month, year. */
export const TypedInput = {
  args: { editable: true, placeholder: 'DD/MM/YYYY' },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('combobox')
    await userEvent.click(input)
    await userEvent.keyboard('25122026')
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(input).toHaveValue('25/12/2026'))
    await expect(args.onChange).toHaveBeenCalled()
  },
}

export const Clearable = {
  args: { modelValue: BASE },
  play: async ({ canvasElement, args }) => {
    const clear = canvasElement.querySelector('.mx-icon-clear')
    await expect(clear).toBeTruthy()
    await userEvent.click(clear)
    await waitFor(() => expect(within(canvasElement).getByRole('combobox')).toHaveValue(''))
    await expect(args.onChange).toHaveBeenCalledWith(undefined, undefined)
  },
}

export const NotClearable = { args: { modelValue: BASE, allowClear: false } }

export const Disabled = { args: { modelValue: BASE, disabled: true } }

export const Empty = { args: { placeholder: 'Select a date' } }

/** Pick a day, confirm with OK: the field shows the date and `change` fires. */
export const PickAndConfirm = {
  args: { modelValue: BASE },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('combobox')
    await userEvent.click(input)
    await waitFor(() => expect(document.querySelector('td[title="2026-12-15"]')).toBeTruthy())
    await userEvent.click(document.querySelector('td[title="2026-12-15"]'))
    await userEvent.click(within(document.body).getByRole('button', { name: 'OK' }))
    await waitFor(() => expect(input).toHaveValue('15/12/2026'))
    await expect(args.onChange).toHaveBeenCalledTimes(1)
  },
}

/** Date-time: the footer offers **Select Time** to switch to the hour/minute panel. */
export const OpenDateTimePanel = {
  args: { showTime: true, modelValue: BASE },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'))
    const body = within(document.body)
    await userEvent.click(await body.findByRole('button', { name: 'Select Time' }))
    await waitFor(() => expect(body.getByRole('button', { name: 'Select Date' })).toBeVisible())
  },
}

// CODE SUGGESTED rules (stories/_proposed/rules-code-d.js), before All variants.
export const Rules = rulesStory('DatePicker')

export const AllVariants = allVariants({
  component: MDatePicker,
  name: 'MDatePicker',
  base: { modelValue: BASE },
  wrap: width(220),
  sections: [
    section('MDatePicker', 'showTime', ['(default: date + time)', false], {
      title: 'showTime',
      default: '(default: date + time)',
      itemProps: (v) => (v === false ? { showTime: false } : {}),
    }),
    section('MDatePicker', 'allowClear', [true, false], { default: true }),
    section('MDatePicker', 'editable', [false, true], { default: false }),
    section('MDatePicker', 'disabled', [false, true], { default: false }),
    { title: 'empty value', items: [{ label: 'placeholder', props: { modelValue: undefined } }] },
  ],
})
