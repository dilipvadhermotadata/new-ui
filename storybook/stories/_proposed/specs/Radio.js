/**
 * Suggested: Radio and SegmentedControl. Replaces MRadioGroup and MRadio.
 * MRadioGroup as-button (tab-like buttons) becomes SegmentedControl.
 */
import { h } from 'vue'
import DsRadio from '../DsRadio.vue'
import DsSegmented from '../DsSegmented.vue'
import DsFormField from '../DsFormField.vue'
import DsSelect from '../DsSelect.vue'
import { used, usesOf, cell, today } from '../helpers'

const IMPACT = [
  { value: 'low', label: 'Low', description: 'One user is affected.' },
  { value: 'medium', label: 'Medium', description: 'A team or department is affected.' },
  { value: 'high', label: 'High', description: 'The whole organisation is affected.' },
]
const VIEW = [{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'calendar', label: 'Calendar' }]
const radio = (props) => () => h(DsRadio, { options: IMPACT.map(({ value, label }) => ({ value, label })), modelValue: 'medium', ...props })
const mrg = (props, width) => () => h('div', width ? { style: `width:${width}px` } : null, [today('MRadioGroup', props)()])
const IMPACT_TODAY = IMPACT.map(({ value, label }) => ({ value, text: label }))
const SUBFILTER = [{ value: 'all', label: 'All Activities' }, { value: 'tech', label: 'Technician' }, { value: 'req', label: 'Requester' }]
const VIEW_TODAY = VIEW.map(({ value, label }) => ({ value, text: label }))
const seg = (props) => () => h(DsSegmented, { options: VIEW, modelValue: 'list', ...props })

export default {
  id: 'Radio',
  group: 'Forms',
  component: 'DsRadio · DsSegmented',
  replaces: ['MRadioGroup', 'MRadio'],
  title: 'Radio & SegmentedControl',
  summary:
    'Two ways to pick one option, both drawn like the product today (dark ring and dot; dark pill for the selected button). Radio for form questions where the options need reading (with a description line). SegmentedControl for 2–5 short options that switch a view or a mode, replacing radio groups drawn as buttons.',
  before: `MRadioGroup (${usesOf('MRadioGroup')}) draws buttons with as-button in ${used('MRadioGroup', 'asButton', ['true'])} places and radios in the rest · MRadio (${usesOf('MRadio')}) with type="button" · size="small" · searchable / asInput flags on a radio group`,
  after: '2 components · Radio: vertical or horizontal · Segmented: 2 sizes',
  api: [
    { prop: 'options', values: '[{ value, label, description?, disabled? }]', default: '[]', note: 'Both components take the same options.' },
    { prop: 'orientation (Radio)', values: 'vertical · horizontal', default: 'vertical', note: 'Horizontal only for 2–3 short labels (Yes / No).' },
    { prop: 'size (Segmented)', values: 'sm 28px · md 32px', default: 'md', note: 'Outer height matches Button and TextField.' },
    { prop: 'appearance (Segmented)', values: 'solid · subtle', default: 'solid', note: 'solid (dark fill) for view switches (List / Board). subtle (light fill, no track, 33px, 14px medium) for the sub-filter under tabs (approved prototype).' },
    { prop: 'block (Segmented)', values: 'boolean', default: 'false', note: 'Equal-width segments that fill the container.' },
    { prop: 'disabled / invalid', values: 'boolean', default: 'false', note: 'invalid on Radio only (a required question).' },
  ],
  useCases: [
    {
      title: 'Switch a view or mode',
      where: 'List / Board / Calendar, Requests / Changes',
      today: mrg({ asButton: true, options: VIEW_TODAY, modelValue: 'list' }),
      todayNote: 'A radio group drawn as joined buttons; looks like a button bar or tabs.',
      suggested: seg({}),
      change: 'Becomes a SegmentedControl: the same dark pill for the selected option and grey text for the others, at one 28px height.',
      count: used('MRadioGroup', 'asButton', ['true']),
    },
    {
      title: 'Answer a form question',
      where: 'Impact, Yes / No, scope choices',
      today: mrg({ options: IMPACT_TODAY, modelValue: 'medium' }),
      todayNote: 'Options in one row; no room for an explanation of each option.',
      suggested: () => h(DsRadio, { options: IMPACT, modelValue: 'medium' }),
      change: 'Options stacked one per line, each with an optional description; horizontal only for 2–3 short labels.',
      count: usesOf('MRadioGroup') - used('MRadioGroup', 'asButton', ['true']),
    },
    {
      title: 'Small button group',
      where: 'Dense toolbars',
      today: mrg({ asButton: true, size: 'small', options: VIEW_TODAY, modelValue: 'list' }),
      todayNote: 'A smaller version of the button-style group.',
      suggested: seg({ size: 'sm' }),
      change: 'One small size, 28px high, the same as small buttons.',
      count: used('MRadioGroup', 'size', ['small']),
    },
    {
      title: 'Locked choice',
      where: 'Choices the user cannot change',
      today: mrg({ disabled: true, options: IMPACT_TODAY, modelValue: 'medium' }),
      todayNote: 'Greyed-out radios.',
      suggested: radio({ disabled: true, orientation: 'horizontal' }),
      same: true,
      change: 'Looks and works the same.',
      count: used('MRadioGroup', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Long list of options',
      where: 'Radio groups with a search box',
      today: mrg({ searchable: true, options: IMPACT_TODAY, modelValue: 'low' }, 300),
      todayNote: 'A radio group with its own search box.',
      suggested: () => h('div', { style: 'width:240px' }, [h(DsSelect, { options: IMPACT.map(({ value, label }) => ({ value, label })), modelValue: 'low', searchable: true })]),
      change: 'Long lists use a Select with search instead of radios.',
      count: used('MRadioGroup', 'searchable', ['true']),
    },
  ],
  sections: [
    {
      title: 'Radio',
      items: [
        cell('vertical', radio({})),
        cell('horizontal', radio({ orientation: 'horizontal' })),
        cell('with descriptions', () => h(DsRadio, { options: IMPACT, modelValue: 'medium' })),
      ],
    },
    {
      title: 'Radio states',
      items: [cell('hover (first)', radio({ forceState: 'hover', modelValue: 'high' })), cell('focus (first)', radio({ forceState: 'focus', modelValue: 'low' })), cell('invalid', radio({ invalid: true, modelValue: undefined })), cell('disabled', radio({ disabled: true }))],
    },
    {
      title: 'SegmentedControl',
      hint: 'replaces MRadioGroup as-button',
      items: [
        cell('md (default)', seg({})),
        cell('sm', seg({ size: 'sm' })),
        cell('hover (second)', seg({ forceState: 'hover' })),
        cell('focus (second)', seg({ forceState: 'focus' })),
        cell('disabled', seg({ disabled: true })),
        cell('block', () => h('div', { style: 'width:320px' }, [h(DsSegmented, { options: [{ value: 'req', label: 'Requests' }, { value: 'chg', label: 'Changes' }], modelValue: 'req', block: true })])),
      ],
    },
    {
      title: 'SegmentedControl · subtle',
      hint: 'approved prototype: sub-filter under tabs, no track, the chosen option gets a light fill',
      items: [
        cell('subtle · md (33px)', () => h(DsSegmented, { appearance: 'subtle', options: SUBFILTER, modelValue: 'all' })),
        cell('subtle · sm', () => h(DsSegmented, { appearance: 'subtle', size: 'sm', options: SUBFILTER, modelValue: 'tech' })),
        cell('subtle · disabled', () => h(DsSegmented, { appearance: 'subtle', disabled: true, options: SUBFILTER, modelValue: 'all' })),
      ],
    },
    {
      title: 'in context',
      items: [
        cell('form question', () => h('div', { style: 'width:340px' }, [h(DsFormField, { label: 'Impact', required: true }, () => h(DsRadio, { options: IMPACT, modelValue: 'low' }))])),
        cell('view switch in a toolbar', () =>
          h('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:24px;width:420px;padding:8px 12px;border:1px solid var(--border-color);border-radius:8px' }, [
            h('span', { style: 'font-weight:600' }, 'My requests'),
            h(DsSegmented, { options: VIEW, modelValue: 'board', size: 'sm' }),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use Radio when options need a description or there are 5+ options shown at once.',
      'Use SegmentedControl to switch a view or mode with 2–5 short labels.',
      'Always have one option selected in a SegmentedControl.',
    ],
    dont: [
      'Don’t use SegmentedControl for navigation between pages; use Tabs.',
      'Don’t make a radio group searchable; use Select for long lists.',
      'Don’t use radios for on/off; use Switch or Checkbox.',
    ],
  },
  migration: [
    { from: '<MRadioGroup as-button>', to: '<SegmentedControl>', count: used('MRadioGroup', 'asButton', ['true']) },
    { from: '<MRadioGroup> (radios)', to: '<Radio>', count: usesOf('MRadioGroup') - used('MRadioGroup', 'asButton', ['true']) },
    { from: '<MRadio> (inside a group)', to: 'options on the group', count: usesOf('MRadio') },
    { from: 'size="small" · searchable · asInput', to: 'size="sm" (Segmented) · Select for long lists', count: used('MRadioGroup', 'size', ['small']) + used('MRadioGroup', 'searchable', ['true']) + used('MRadioGroup', 'asInput', ['true']) },
  ],
}
