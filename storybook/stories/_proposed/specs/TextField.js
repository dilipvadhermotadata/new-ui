/**
 * Suggested: TextField. Replaces MInput, MInputNumber and MInputGroup, and the
 * input that FlotoFormItem draws itself today.
 */
import { h, resolveComponent } from 'vue'
import DsTextField from '../DsTextField.vue'
import DsFormField from '../DsFormField.vue'
import { used, usesOf, cell, col, today, variants } from '../helpers'

const tf = (props = {}, slots = {}) => () => h('div', { style: 'width:240px' }, [h(DsTextField, { placeholder: 'Enter subject', ...props }, slots)])
const W = (render, width = 240) => () => h('div', { style: `width:${width}px` }, [render()])
const mi = (props = {}, width) => W(today('MInput', { placeholder: 'Enter subject', ...props }), width)
const mn = (props = {}) => W(today('MInputNumber', { precision: 0, ...props }), 160)
const search = () => h('svg', { class: 'ds-svg', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, [h('circle', { cx: 7, cy: 7, r: 4.5 }), h('path', { d: 'M10.5 10.5L14 14' })])

export default {
  id: 'TextField',
  group: 'Forms',
  component: 'DsTextField',
  replaces: ['MInput', 'MInputNumber', 'MInputGroup'],
  title: 'TextField',
  summary:
    'One text control for single-line, multi-line, number, password and email input. The product’s own input (32px, 4px radius, light border, 0.8rem text, blue border on hover and focus) with every state drawn the same way as Select and DatePicker, so a form reads as one surface. Label, help and error live in FormField, not in the input.',
  before: `3 components (MInput ${usesOf('MInput')}, MInputNumber ${usesOf('MInputNumber')}, MInputGroup ${usesOf('MInputGroup')}) + inputs drawn inside FlotoFormItem (type="textarea" ${used('FlotoFormItem', 'type', ['textarea'])}, type="number" ${used('FlotoFormItem', 'type', ['number'])}) · 3 sizes · bordered on/off`,
  after: '1 component · 5 types · 2 sizes · 6 states',
  api: [
    { prop: 'type', values: 'text · textarea · number · password · email', default: 'text', note: 'textarea grows with rows; number keeps the same box (no spinner arrows), units go in #suffix.' },
    { prop: 'size', values: 'sm 28px · md 32px', default: 'md', note: 'sm only in dense tables, filters and toolbars. No large size: page titles are not inputs.' },
    { prop: 'invalid', values: 'boolean', default: 'false', note: 'Red border. Set by FormField when it has an error; the message is shown by FormField.' },
    { prop: 'disabled / readonly', values: 'boolean', default: 'false', note: 'disabled = cannot change and not submitted. readonly = shown as text in a filled box, can be copied.' },
    { prop: 'clearable', values: 'boolean', default: 'false', note: 'Clear button when there is a value. Use for search and filters.' },
    { prop: 'maxlength', values: 'number', default: '—', note: 'On textarea, shows a "12 / 4000" counter.' },
    { prop: '#prefix / #suffix', values: 'slot', default: '—', note: 'Icon (search) or unit (hours, %, GB). Replaces MInputGroup compact.' },
  ],
  useCases: [
    {
      title: 'Short text',
      where: 'Subject, name, title fields',
      today: mi({ modelValue: 'Laptop not booting' }),
      todayNote: 'Single-line input, 32px high.',
      suggested: tf({ modelValue: 'Laptop not booting' }),
      same: true,
      change: 'Looks and works the same; hover, focus and error now match Select and DatePicker.',
      count: usesOf('MInput') - used('MInput', 'type', ['textarea', 'number']),
    },
    {
      title: 'Long text',
      where: 'Description, comment, reason fields',
      today: mi({ type: 'textarea', rows: 3, modelValue: 'The laptop shows a black screen after the logo.' }, 280),
      todayNote: 'Multi-line box; the height is set differently on each screen (2 to 8 rows) and there is no character count.',
      suggested: tf({ type: 'textarea', rows: 3, maxlength: 4000, modelValue: 'The laptop shows a black screen after the logo.' }),
      change: 'Same box, with a character count when there is a limit.',
      count: used('MInput', 'type', ['textarea']) + used('FlotoFormItem', 'type', ['textarea']),
    },
    {
      title: 'Number with a unit',
      where: 'Hours, days, GB, percent',
      today: mn({ modelValue: 8 }),
      todayNote: 'A separate number input with up / down arrows; the unit is written in the label.',
      suggested: tf({ type: 'number', modelValue: 8 }, { suffix: () => 'hours' }),
      change: 'Same box as text fields, no arrows, unit shown inside the field.',
      count: usesOf('MInputNumber') + used('MInput', 'type', ['number']) + used('FlotoFormItem', 'type', ['number']),
      from: ['MInputNumber'],
    },
    {
      title: 'Two inputs joined',
      where: 'Phone code + number, start + end IP',
      today: W(() => h(resolveComponent('MInputGroup'), { compact: true }, () => [
        h(resolveComponent('MInput'), { style: 'width:30%', modelValue: '+91' }),
        h(resolveComponent('MInput'), { style: 'width:70%', modelValue: '98250 12345' }),
      ]), 280),
      todayNote: 'Two inputs glued together with a group wrapper.',
      suggested: tf({ modelValue: '98250 12345' }, { prefix: () => '+91' }),
      change: 'One field with the fixed part (code, unit, protocol) shown inside it.',
      count: usesOf('MInputGroup'),
      from: ['MInputGroup'],
    },
    {
      title: 'Search box',
      where: 'Search in lists, drawers and pickers',
      today: mi({ placeholder: 'Search requests', allowClear: true }, 240),
      todayNote: 'Plain input; the search icon and clear button are added differently per screen.',
      suggested: tf({ placeholder: 'Search requests', modelValue: 'printer', clearable: true }, { prefix: search }),
      change: 'Search icon at the start and a clear button, the same on every screen.',
    },
    {
      title: 'Value that cannot be changed',
      where: 'IDs, generated keys, disabled fields',
      today: variants([['disabled', mi({ disabled: true, modelValue: 'Auto-generated' }, 180)], ['readonly', mi({ readonly: true, modelValue: 'REQ-10423' }, 180)]]),
      todayNote: 'Disabled and read-only look almost the same.',
      suggested: () => col([tf({ disabled: true, modelValue: 'Auto-generated' })(), tf({ readonly: true, modelValue: 'REQ-10423' })()]),
      change: 'Disabled is greyed out; read-only is a filled box whose text can still be copied.',
      count: used('MInput', 'disabled', ['(dynamic)', 'true']) + used('MInput', 'readonly', ['true']) + used('MInput', 'readOnly', ['true', '(dynamic)']),
    },
    {
      title: 'Small and large inputs',
      where: 'Filters, inline edits',
      today: variants([['small', mi({ size: 'small', modelValue: 'Filter' }, 160)], ['large', mi({ size: 'large', modelValue: 'Title' }, 160)]]),
      todayNote: 'Three sizes; large is used for a few titles.',
      suggested: () => col([tf({ size: 'sm', modelValue: 'Filter' })(), tf({ modelValue: 'Title' })()]),
      change: 'Two sizes only: 28px for dense filters, 32px everywhere else.',
      count: used('MInput', 'size', ['small', 'large']),
    },
    {
      title: 'Whole-number input',
      where: 'Counts, limits, durations',
      today: mn({ modelValue: 5, min: 0, max: 100 }),
      todayNote: 'Number input with arrows; decimals controlled per screen.',
      suggested: tf({ type: 'number', modelValue: 5 }),
      change: 'Same box as other fields; limits are checked by the form and shown as an error.',
      count: usesOf('MInputNumber'),
      from: ['MInputNumber'],
    },
  ],
  sections: [
    {
      title: 'type',
      items: [
        cell('text', tf({ modelValue: 'Laptop not booting' })),
        cell('textarea · maxlength', tf({ type: 'textarea', modelValue: 'The laptop shows a black screen after the logo.', maxlength: 4000, rows: 3 })),
        cell('number + unit', tf({ type: 'number', modelValue: 8 }, { suffix: () => 'hours' })),
        cell('password', tf({ type: 'password', modelValue: 'secret123' })),
        cell('email', tf({ type: 'email', placeholder: 'name@company.com' })),
      ],
    },
    {
      title: 'size',
      items: [cell('sm · 28px', tf({ size: 'sm', modelValue: 'Dense table filter' })), cell('md · 32px (default)', tf({ modelValue: 'Form field' }))],
    },
    {
      title: 'states',
      hint: 'the same six states as Select and DatePicker',
      items: [
        cell('default (empty)', tf()),
        cell('hover', tf({ forceState: 'hover' })),
        cell('focus', tf({ forceState: 'focus', modelValue: 'Laptop' })),
        cell('invalid', tf({ invalid: true, modelValue: 'x' })),
        cell('disabled', tf({ disabled: true, modelValue: 'Auto-generated' })),
        cell('readonly', tf({ readonly: true, modelValue: 'REQ-10423' })),
      ],
    },
    {
      title: 'prefix, suffix, clearable',
      items: [
        cell('#prefix search · clearable', tf({ placeholder: 'Search requests', modelValue: 'printer', clearable: true }, { prefix: search })),
        cell('#suffix unit', tf({ type: 'number', modelValue: 250 }, { suffix: () => 'GB' })),
        cell('#prefix text', tf({ placeholder: 'company.com' }, { prefix: () => 'https://' })),
      ],
    },
    {
      title: 'in context',
      hint: 'inside FormField: label, required, help, error',
      items: [
        cell('required + help', () =>
          h('div', { style: 'width:300px' }, [h(DsFormField, { label: 'Subject', required: true, help: 'A short summary the requester will see.' }, () => h(DsTextField, { placeholder: 'e.g. Laptop not booting' }))])
        ),
        cell('error', () =>
          h('div', { style: 'width:300px' }, [h(DsFormField, { label: 'Estimated effort', required: true, error: 'Enter a number greater than 0.' }, () => h(DsTextField, { type: 'number', modelValue: 0, invalid: true }, { suffix: () => 'hours' }))])
        ),
        cell('filter bar (sm)', () =>
          col([h(DsTextField, { size: 'sm', placeholder: 'Search', clearable: true }, { prefix: search })], 8, 220)
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Always wrap in FormField so every input has a visible label.',
      'Put units (hours, GB, %) in #suffix, not in the label.',
      'Use placeholder only for an example ("e.g. …"), never as the label.',
      'Use readonly for values the user may copy but not change (IDs, generated keys).',
    ],
    dont: [
      'Don’t use a large size; there is no third height.',
      'Don’t remove the border (bordered=false) to make an inline editor; use a dedicated inline-edit pattern.',
      'Don’t draw your own number spinner or input group; use #prefix/#suffix.',
      'Don’t show errors with a tooltip; FormField shows them under the control.',
    ],
  },
  migration: [
    { from: '<MInput> (text)', to: '<TextField>', count: usesOf('MInput') - used('MInput', 'type', ['textarea', 'number']) },
    { from: '<MInput type="textarea"> · FlotoFormItem type="textarea"', to: '<TextField type="textarea">', count: used('MInput', 'type', ['textarea']) + used('FlotoFormItem', 'type', ['textarea']) },
    { from: '<MInputNumber> · MInput/FlotoFormItem type="number"', to: '<TextField type="number">', count: usesOf('MInputNumber') + used('MInput', 'type', ['number']) + used('FlotoFormItem', 'type', ['number']) },
    { from: '<MInputGroup compact>', to: '#prefix / #suffix slots', count: usesOf('MInputGroup') },
    { from: 'size="small" · "large"', to: 'size="sm" · removed', count: used('MInput', 'size', ['small', 'large']) + used('FlotoFormItem', 'size', ['small']) },
    { from: ':bordered="false"', to: 'removed (one look)', count: used('MInput', 'bordered', ['false']) + used('FlotoFormItem', 'bordered', ['false']) },
  ],
}
