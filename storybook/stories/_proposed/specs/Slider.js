/**
 * Suggested: Slider. Replaces MSlider. Always shows the value next to the
 * track (text or inputs), so the slider is never the only way to set it.
 */
import { h } from 'vue'
import DsSlider from '../DsSlider.vue'
import DsFormField from '../DsFormField.vue'
import { used, usesOf, cell, today } from '../helpers'

const sl = (props, width = 320) => () => h('div', { style: `width:${width}px` }, [h(DsSlider, props)])
const msl = (props, width = 260) => () => h('div', { style: `width:${width}px;padding:8px 0` }, [today('MSlider', { min: 0, max: 100, step: 1, ...props })()])
const MARKS = [{ value: 0, label: '0%' }, { value: 50, label: '50%' }, { value: 100, label: '100%' }]

export default {
  id: 'Slider',
  group: 'Forms',
  component: 'DsSlider',
  replaces: ['MSlider'],
  title: 'Slider',
  summary:
    'The product’s slider (light rail, dark fill, 14px white handle with a dark ring). Pick a value or a range on a known scale (thresholds, percentages, ranges of days). The current value is always visible next to the track, and an input can be added for exact numbers, so keyboard and screen-reader users never depend on dragging.',
  before: `MSlider ${usesOf('MSlider')} uses · tooltip on/off (tooltipOpen, tooltipVisible) · dots on ${used('MSlider', 'dots', ['true', '(dynamic)'])} · marks on ${used('MSlider', 'marks', ['(dynamic)'])}`,
  after: '1 component · single or range · marks · optional inputs · value always shown',
  api: [
    { prop: 'v-model', values: 'number · [from, to]', default: '0', note: 'An array makes it a range slider with two thumbs.' },
    { prop: 'min / max / step', values: 'number', default: '0 / 100 / 1', note: 'Use step to snap (5 %, 1 day).' },
    { prop: 'marks', values: '[{ value, label }]', default: '[]', note: 'Labels under the track for the important points only (start, middle, end).' },
    { prop: 'withInput', values: 'boolean', default: 'false', note: 'Number input(s) next to the track for exact values.' },
    { prop: 'unit', values: 'string', default: '—', note: 'Shown after the value: "%", "days".' },
    { prop: 'disabled', values: 'boolean', default: 'false', note: '' },
  ],
  useCases: [
    {
      title: 'Set a threshold',
      where: 'Alert or score thresholds in admin settings',
      today: msl({ modelValue: 40 }),
      todayNote: 'The value is only visible in a tooltip while dragging (turned off in some places).',
      suggested: sl({ modelValue: 40, unit: '%' }, 260),
      change: 'The value is always shown next to the track.',
      count: usesOf('MSlider'),
    },
    {
      title: 'Exact number needed',
      where: 'Percentages and limits that must be precise',
      today: msl({ modelValue: 30 }),
      todayNote: 'The only way to set the value is dragging.',
      suggested: sl({ modelValue: 30, withInput: true, unit: '%' }, 320),
      change: 'A number box next to the track lets users type the exact value.',
      count: usesOf('MSlider'),
    },
    {
      title: 'Steps on the track',
      where: 'Scales with fixed steps',
      today: msl({ modelValue: 50, step: 10, dots: true }),
      todayNote: 'A dot for every step, with no labels.',
      suggested: sl({ modelValue: 50, marks: MARKS, unit: '%' }, 260),
      change: 'Labels only at the important points (start, middle, end).',
      count: used('MSlider', 'dots', ['true', '(dynamic)']) + used('MSlider', 'marks', ['(dynamic)']),
    },
    {
      title: 'Locked value',
      where: 'Read-only settings',
      today: msl({ modelValue: 40, disabled: true }),
      todayNote: 'Greyed-out track and handle.',
      suggested: sl({ modelValue: 40, unit: '%', disabled: true }, 260),
      change: 'Same greyed-out look, and the value is shown so it can still be read.',
      count: used('MSlider', 'disabled', ['(dynamic)']),
    },
  ],
  sections: [
    {
      title: 'single and range',
      items: [
        cell('single', sl({ modelValue: 40, unit: '%', label: 'Threshold' })),
        cell('range', sl({ modelValue: [20, 70], unit: '%' })),
      ],
    },
    {
      title: 'options',
      items: [
        cell('with marks', sl({ modelValue: 50, marks: MARKS, unit: '%' })),
        cell('with input', sl({ modelValue: 30, withInput: true, unit: '%' }, 380)),
        cell('range with inputs', sl({ modelValue: [3, 14], min: 0, max: 30, withInput: true, unit: 'd' }, 460)),
      ],
    },
    {
      title: 'states',
      items: [
        cell('default', sl({ modelValue: 40, unit: '%' }, 260)),
        cell('focus (keyboard)', sl({ modelValue: 40, unit: '%', forceState: 'focus' }, 260)),
        cell('disabled', sl({ modelValue: 40, unit: '%', disabled: true }, 260)),
      ],
    },
    {
      title: 'in context',
      items: [
        cell('form field: alert threshold', () =>
          h('div', { style: 'width:400px' }, [
            h(DsFormField, { label: 'Disk usage alert', help: 'Create an incident when usage goes above this value.' }, () => h(DsSlider, { modelValue: 85, marks: MARKS, withInput: true, unit: '%' })),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Show the value next to the slider, or add inputs for exact numbers.',
      'Use a range slider for "between" filters (age of tickets, 3–14 days).',
      'Label only the important marks (start, middle, end).',
      'Support arrow keys (step) and Page Up / Page Down (10 steps).',
    ],
    dont: [
      'Don’t use a slider when the exact number matters and the range is large; use TextField type="number".',
      'Don’t hide the value in a hover tooltip.',
      'Don’t use a slider for fewer than 5 choices; use SegmentedControl.',
    ],
  },
  migration: [
    { from: '<MSlider>', to: '<Slider>', count: usesOf('MSlider') },
    { from: 'tooltipOpen / tooltipVisible = false', to: 'removed (value always shown)', count: used('MSlider', 'tooltipOpen', ['false']) + used('MSlider', 'tooltipVisible', ['false']) },
    { from: 'dots', to: 'marks', count: used('MSlider', 'dots', ['true', '(dynamic)']) },
  ],
}
