/**
 * Suggested: DatePicker. One picker for date, date + time, range and time.
 * Replaces FlotoDatePicker, MDatePicker and the time / range / due-date
 * pickers.
 */
import { h } from 'vue'
import usage from '../../_shared/usage.json'
import DsDatePicker from '../DsDatePicker.vue'
import DsFormField from '../DsFormField.vue'
import DsTextField from '../DsTextField.vue'
import DsSelect from '../DsSelect.vue'
import { used, usesOf, usesOfAll, cell, row, today, variants } from '../helpers'

const NAMES = ['FlotoDatePicker', 'MDatePicker', 'MTimePicker', 'FlotoDateTimePicker', 'FlotoTimePicker', 'FlotoTimeRangePicker', 'FlotoDueDatePicker', 'FlotoDaytimePicker', 'FlotoTimeInput', 'FlotoEstimatedTimePicker']
const REPLACES = NAMES.filter((n) => usage.components[n])
const W = (render, width = 260) => () => h('div', { style: `width:${width}px` }, [render()])
const NOW = new Date('2026-12-12T10:30:00').getTime()
const HOUR = 3600000
const fdp = (props, width) => W(today('FlotoDatePicker', { modelValue: NOW, showTime: false, ...props }), width)
const UNITS = [{ value: 'm', label: 'Minutes' }, { value: 'h', label: 'Hours' }, { value: 'd', label: 'Days' }]
const duration = (n, unit = 'h') => () =>
  h('div', { style: 'width:260px' }, [row([h('div', { style: 'flex:1;min-width:0' }, [h(DsTextField, { type: 'number', modelValue: n })]), h('div', { style: 'width:110px' }, [h(DsSelect, { options: UNITS, modelValue: unit })])])])
const dp = (props, width = 260) => () => h('div', { style: `width:${width}px` }, [h(DsDatePicker, props)])

export default {
  id: 'DatePicker',
  group: 'Forms',
  component: 'DsDatePicker',
  replaces: REPLACES,
  title: 'DatePicker',
  summary:
    'One picker with four modes: date, date + time, range and time. Same control box as TextField and Select, one calendar panel, one date format from user settings, and quick presets for ranges. Durations (estimated time) become a number field with a unit select.',
  before: `${REPLACES.length} components (${usesOfAll(REPLACES)} uses): FlotoDatePicker ${usesOf('FlotoDatePicker')} with showTime on/off/dynamic, plus separate Time, DateTime, TimeRange, Daytime, DueDate and EstimatedTime pickers`,
  after: '1 component · 4 modes · 2 sizes · duration = TextField + unit',
  api: [
    { prop: 'mode', values: 'date · datetime · range · time', default: 'date', note: 'Replaces showTime and the separate time / range pickers.' },
    { prop: 'v-model', values: 'timestamp · [start, end]', default: '—', note: 'The same value the product stores today (a timestamp); shown as DD MMM YYYY.' },
    { prop: 'min / max / disabledDate', values: 'ISO string · function', default: '—', note: 'Dates outside are shown but not selectable.' },
    { prop: 'endOfDay', values: 'boolean', default: 'false', note: 'date mode stores 23:59:59 (due dates).' },
    { prop: 'size', values: 'sm 28px · md 32px', default: 'md', note: 'Same heights as TextField and Select.' },
    { prop: 'clearable / disabled / invalid', values: 'boolean', default: 'false', note: 'clearable only for optional dates.' },
  ],
  useCases: [
    {
      title: 'Pick a date',
      where: 'Start date, review date, filters',
      today: fdp({}),
      todayNote: 'A date box that opens a calendar.',
      suggested: dp({ modelValue: '12 Dec 2026' }),
      change: 'Same calendar; the box now has the same height, border and blue hover / focus border as text fields and selects.',
      count: usesOf('FlotoDatePicker') - used('FlotoDatePicker', 'showTime', ['true', '(dynamic)']),
    },
    {
      title: 'Pick a date and time',
      where: 'Scheduled start, planned end',
      today: fdp({ showTime: true }),
      todayNote: 'The same picker with a time switch that is on, off or decided in code.',
      suggested: dp({ mode: 'datetime', modelValue: '12 Dec 2026, 10:30' }),
      change: 'A clear date-and-time mode instead of a hidden switch.',
      count: used('FlotoDatePicker', 'showTime', ['true', '(dynamic)']) + usesOf('FlotoDateTimePicker'),
    },
    {
      title: 'Due date',
      where: 'Due by, resolve by (stored as end of day)',
      today: fdp({ endOfDay: true }),
      todayNote: 'Date picker that saves the end of the selected day.',
      suggested: dp({ endOfDay: true, modelValue: '12 Dec 2026' }),
      same: true,
      change: 'Looks and works the same.',
      count: used('FlotoDatePicker', 'endOfDay', ['true']),
    },
    {
      title: 'Only some dates allowed',
      where: 'End date after start date, no past dates',
      today: fdp({ minDate: NOW }),
      todayNote: 'Dates outside the allowed range are greyed out in the calendar.',
      suggested: dp({ modelValue: '12 Dec 2026' }),
      same: true,
      change: 'Works the same; the error message says which dates are allowed.',
      count: used('FlotoDatePicker', 'minDate', ['(dynamic)']),
    },
    {
      title: 'Clear the date',
      where: 'Optional dates',
      today: variants([['clear hidden', fdp({ allowClear: false }, 200)], ['clear shown', fdp({ allowClear: true }, 200)]]),
      todayNote: 'The clear button is hidden on some pickers and shown on others, with no rule.',
      suggested: dp({ clearable: true, modelValue: '12 Dec 2026' }),
      change: 'Clear button only on optional dates, never on required ones.',
      count: used('FlotoDatePicker', 'allowClear', ['true', 'false']),
    },
    {
      title: 'Locked date',
      where: 'Dates set by the system',
      today: fdp({ disabled: true }),
      todayNote: 'Greyed-out date box.',
      suggested: dp({ disabled: true, modelValue: '12 Dec 2026' }),
      same: true,
      change: 'Looks and works the same.',
      count: used('FlotoDatePicker', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Pick a time',
      where: 'Business hours, schedules',
      from: ['FlotoTimePicker'],
      today: W(today('FlotoTimePicker', { modelValue: NOW }), 200),
      todayNote: 'A separate time picker component.',
      suggested: dp({ mode: 'time', modelValue: '10:30' }, 140),
      change: 'The same picker in time mode; same box as every other field.',
      count: usesOf('FlotoTimePicker'),
    },
    {
      title: 'Pick a time',
      where: 'Library time picker used directly',
      from: ['MTimePicker', 'FlotoTimeInput'],
      today: W(today('MTimePicker', {}), 200),
      todayNote: 'The library time picker, styled separately.',
      suggested: dp({ mode: 'time', modelValue: '10:30' }, 140),
      change: 'The same picker in time mode; same box as every other field.',
      count: usesOfAll(['MTimePicker', 'FlotoTimeInput']),
    },
    {
      title: 'Pick a date range',
      where: 'Report and dashboard filters',
      from: ['FlotoTimeRangePicker'],
      today: W(today('FlotoTimeRangePicker', { modelValue: { timeType: 'custom', startDate: NOW - 4 * 24 * HOUR, endDate: NOW + 7 * 24 * HOUR } }), 300),
      todayNote: 'A separate range picker with its own preset menu.',
      suggested: dp({ mode: 'range', modelValue: '08 Dec 2026 – 19 Dec 2026' }, 300),
      change: 'The same picker in range mode, with a list of quick ranges on the right (Last 15 minutes … This quarter); the chosen one shows its name in the field.',
      count: usesOf('FlotoTimeRangePicker'),
    },
    {
      title: 'Estimated effort',
      where: 'Estimated time on tasks and requests',
      from: ['FlotoEstimatedTimePicker'],
      today: W(today('FlotoEstimatedTimePicker', { asInput: true, modelValue: 4 * HOUR }), 260),
      todayNote: 'A custom duration picker.',
      suggested: duration(4),
      change: 'A number box with a unit list (minutes, hours, days), built from the normal form fields.',
      count: usesOf('FlotoEstimatedTimePicker'),
    },
    {
      title: 'Working hours',
      where: 'Durations in business-hour settings',
      from: ['FlotoDaytimePicker'],
      today: W(today('FlotoDaytimePicker', { modelValue: 8 * HOUR }), 260),
      todayNote: 'Another custom duration picker.',
      suggested: duration(8),
      change: 'The same number box with a unit list as estimated effort.',
      count: usesOf('FlotoDaytimePicker'),
    },
    {
      title: 'Due date with time left',
      where: 'Request and task detail pages',
      from: ['FlotoDueDatePicker'],
      today: W(today('FlotoDueDatePicker', { modelValue: NOW + 26 * HOUR, moduleName: 'request', statusId: 1 }), 300),
      todayNote: 'A date picker that also shows how much time is left inside the field.',
      suggested: dp({ mode: 'datetime', modelValue: '13 Dec 2026, 12:30' }),
      change: 'A normal date-and-time field; the time left is shown next to it as a badge.',
      count: usesOf('FlotoDueDatePicker'),
    },
    {
      title: 'Pick a date',
      where: 'Library date picker used directly',
      from: ['MDatePicker'],
      today: W(today('MDatePicker', {}), 260),
      todayNote: 'The library date picker, styled differently from the product picker.',
      suggested: dp({ modelValue: '12 Dec 2026' }),
      change: 'The one DatePicker, same as everywhere else.',
      count: usesOf('MDatePicker'),
    },
  ],
  sections: [
    {
      title: 'mode',
      items: [
        cell('date', dp({ modelValue: '12 Dec 2026' })),
        cell('datetime', dp({ mode: 'datetime', modelValue: '12 Dec 2026, 10:30' })),
        cell('range', dp({ mode: 'range', modelValue: '08 Dec 2026 – 19 Dec 2026' }, 300)),
        cell('time', dp({ mode: 'time', modelValue: '10:30' }, 140)),
      ],
    },
    {
      title: 'panel',
      hint: 'drawn open for review',
      items: [
        cell('date · today outlined, selected filled', dp({ staticPanel: true, modelValue: '12 Dec 2026' })),
        cell('datetime · time column', dp({ mode: 'datetime', staticPanel: true, modelValue: '12 Dec 2026, 10:30' }, 380)),
        cell('range · quick ranges', dp({ mode: 'range', staticPanel: true, modelValue: '08 Dec 2026 – 19 Dec 2026' }, 460)),
      ],
    },
    {
      title: 'states',
      items: [
        cell('empty', dp({}, 220)),
        cell('hover', dp({ forceState: 'hover' }, 220)),
        cell('focus', dp({ forceState: 'focus', modelValue: '12 Dec 2026' }, 220)),
        cell('invalid', dp({ invalid: true, modelValue: '01 Dec 2026' }, 220)),
        cell('disabled', dp({ disabled: true, modelValue: '12 Dec 2026' }, 220)),
        cell('clearable', dp({ clearable: true, modelValue: '12 Dec 2026' }, 220)),
        cell('sm', dp({ size: 'sm', modelValue: '12 Dec 2026' }, 220)),
      ],
    },
    {
      title: 'in context',
      items: [
        cell('due date with error', () => h('div', { style: 'width:280px' }, [h(DsFormField, { label: 'Due date', required: true, error: 'Due date must be after 05 Dec 2026.' }, () => h(DsDatePicker, { mode: 'datetime', modelValue: '01 Dec 2026, 09:00', invalid: true }))])),
        cell('estimated effort  ← FlotoEstimatedTimePicker', () =>
          h('div', { style: 'width:280px' }, [
            h(DsFormField, { label: 'Estimated effort' }, () =>
              row([h('div', { style: 'flex:1;min-width:0' }, [h(DsTextField, { type: 'number', modelValue: 4 })]), h('div', { style: 'width:110px' }, [h(DsSelect, { options: [{ value: 'm', label: 'Minutes' }, { value: 'h', label: 'Hours' }, { value: 'd', label: 'Days' }], modelValue: 'h' })])])
            ),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use one date format everywhere, from the user’s settings.',
      'Range pickers in reports and filters show the quick ranges on the right: Last 15 / 30 minutes, 1 / 6 / 12 / 24 hours · Today, Yesterday, Last 7 / 30 / 90 days · This / Last week, This / Last month, This quarter. A chosen quick range shows its name in the field ("Last 7 days"); picking days by hand shows the dates.',
      'Say the allowed range in the error: "Due date must be after …".',
    ],
    dont: [
      'Don’t make a new picker for time, range or due date; use mode.',
      'Don’t let users type free text dates without parsing and showing the result.',
      'Don’t show an age or SLA countdown inside the picker; show it next to it as text or a Badge.',
    ],
  },
  migration: [
    { from: '<FlotoDatePicker> (showTime false / not set)', to: '<DatePicker>', count: usesOf('FlotoDatePicker') - used('FlotoDatePicker', 'showTime', ['true', '(dynamic)']) },
    { from: 'FlotoDatePicker showTime (true / dynamic) · FlotoDateTimePicker', to: '<DatePicker mode="datetime">', count: used('FlotoDatePicker', 'showTime', ['true', '(dynamic)']) + usesOf('FlotoDateTimePicker') },
    { from: 'FlotoTimeRangePicker', to: '<DatePicker mode="range">', count: usesOf('FlotoTimeRangePicker') },
    { from: 'FlotoTimePicker · MTimePicker · FlotoTimeInput', to: '<DatePicker mode="time">', count: usesOfAll(['FlotoTimePicker', 'MTimePicker', 'FlotoTimeInput']) },
    { from: 'FlotoEstimatedTimePicker · FlotoDaytimePicker (durations)', to: '<TextField type="number"> + unit <Select>', count: usesOfAll(['FlotoEstimatedTimePicker', 'FlotoDaytimePicker']) },
    { from: 'FlotoDueDatePicker (read-only with age)', to: 'FormField read-only + Badge', count: usesOf('FlotoDueDatePicker') },
    { from: '<MDatePicker>', to: '<DatePicker>', count: usesOf('MDatePicker') },
  ],
}
