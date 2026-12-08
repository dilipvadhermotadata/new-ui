/**
 * Suggested: Checkbox. Replaces MCheckbox, MCheckboxGroup, FlotoCheckbox and
 * FlotoCheckboxGroup.
 */
import { h } from 'vue'
import DsCheckbox from '../DsCheckbox.vue'
import DsFormField from '../DsFormField.vue'
import { used, usesOf, cell, col, today, variants } from '../helpers'

const cb = (props) => () => h(DsCheckbox, { label: 'Notify requester', ...props })
const mc = (props, label = 'Notify requester') => today('MCheckbox', props, label)
const EVENTS = [{ label: 'Request created', value: 1 }, { label: 'Status changed', value: 2 }, { label: 'New comment', value: 3 }]

export default {
  id: 'Checkbox',
  group: 'Forms',
  component: 'DsCheckbox',
  replaces: ['MCheckbox', 'MCheckboxGroup', 'FlotoCheckbox', 'FlotoCheckboxGroup'],
  title: 'Checkbox',
  summary:
    'The product’s checkbox (grey border, white box, dark tick) at one 16px size, with an optional second line of description. Checked, indeterminate (for "select all") and disabled are the only visual changes. A group is just a FormField with checkboxes stacked 8px apart.',
  before: `4 components (MCheckbox ${usesOf('MCheckbox')}, MCheckboxGroup ${usesOf('MCheckboxGroup')}, FlotoCheckbox ${usesOf('FlotoCheckbox')}, FlotoCheckboxGroup ${usesOf('FlotoCheckboxGroup')}) · size="sm" in ${used('MCheckbox', 'size', ['sm'])} place`,
  after: '1 component · 1 size · label + description',
  api: [
    { prop: 'v-model', values: 'boolean', default: 'false', note: 'For a list, bind each checkbox to an item, or use FormField + v-for.' },
    { prop: 'indeterminate', values: 'boolean', default: 'false', note: 'Only for a parent "select all" when some children are selected.' },
    { prop: 'label / description', values: 'string', default: '—', note: 'Label is required (or aria-label in table rows). Description is 12px, one line.' },
    { prop: 'disabled / invalid', values: 'boolean', default: 'false', note: 'invalid only for a required consent ("I accept the terms").' },
  ],
  useCases: [
    {
      title: 'Yes / no option in a form',
      where: 'Notify requester, Send email, Mark as private',
      today: variants([['unchecked', mc({})], ['checked', mc({ checked: true })]]),
      todayNote: 'A 16px box with the label on the right.',
      suggested: () => col([cb({})(), cb({ modelValue: true })()]),
      same: true,
      change: 'Looks and works the same.',
      count: usesOf('MCheckbox') + usesOf('FlotoCheckbox'),
    },
    {
      title: 'Select all rows',
      where: 'Header checkbox in tables and lists',
      today: mc({ indeterminate: true }, 'Select all'),
      todayNote: 'A dash in the box when only some rows are selected.',
      suggested: cb({ indeterminate: true, label: 'Select all' }),
      same: true,
      change: 'Looks and works the same.',
      count: used('MCheckbox', 'indeterminate', ['(dynamic)', 'true']),
    },
    {
      title: 'Locked option',
      where: 'Options the user is not allowed to change',
      today: variants([['disabled', mc({ disabled: true })], ['disabled · checked', mc({ disabled: true, checked: true })]]),
      todayNote: 'Greyed out box and label.',
      suggested: () => col([cb({ disabled: true })(), cb({ disabled: true, modelValue: true })()]),
      same: true,
      change: 'Looks and works the same.',
      count: used('MCheckbox', 'disabled', ['(dynamic)', 'true']),
    },
    {
      title: 'Group of options',
      where: 'Notify on: created, status changed, new comment',
      today: () => h('div', { style: 'width:300px' }, [today('MCheckboxGroup', { options: EVENTS, modelValue: [1, 2] })()]),
      todayNote: 'Options sit in one row and wrap; there is no group label or help text.',
      suggested: () =>
        h('div', { style: 'width:300px' }, [
          h(DsFormField, { label: 'Notify on', help: 'Choose at least one.' }, () => col(EVENTS.map((e, i) => h(DsCheckbox, { label: e.label, modelValue: i < 2 })))),
        ]),
      change: 'Options stacked 8px apart inside a labelled field, with help or error text under them.',
      count: usesOf('MCheckboxGroup') + usesOf('FlotoCheckboxGroup'),
    },
    {
      title: 'Option with an explanation',
      where: 'Settings that need one line of detail',
      today: () => col([mc({ checked: true })(), h('div', { style: 'font-size:12px;color:var(--neutral-regular);padding-left:24px' }, 'Sends an email when the status changes.')], 2),
      todayNote: 'The explanation is added by hand as separate text, styled differently on each screen.',
      suggested: cb({ modelValue: true, description: 'Sends an email when the status changes.' }),
      change: 'A description line is built in, always 12px and aligned under the label.',
    },
    {
      title: 'Small checkbox',
      where: 'One dense list',
      today: mc({ size: 'sm', checked: true }),
      todayNote: 'A small size is asked for in one place, but the checkbox has no small size, so it looks the same.',
      suggested: cb({ modelValue: true }),
      same: true,
      change: 'Looks the same; the setting that did nothing is removed from the code.',
      count: used('MCheckbox', 'size', ['sm']),
    },
  ],
  sections: [
    {
      title: 'value',
      items: [cell('unchecked', cb({})), cell('checked', cb({ modelValue: true })), cell('indeterminate', cb({ indeterminate: true, label: 'Select all' }))],
    },
    {
      title: 'states',
      items: [
        cell('hover', cb({ forceState: 'hover' })),
        cell('focus', cb({ forceState: 'focus', modelValue: true })),
        cell('invalid', cb({ invalid: true, label: 'I accept the terms' })),
        cell('disabled', cb({ disabled: true })),
        cell('disabled · checked', cb({ disabled: true, modelValue: true })),
      ],
    },
    {
      title: 'with description',
      items: [cell('label + description', cb({ modelValue: true, label: 'Notify requester', description: 'Sends an email when the status changes.' }))],
    },
    {
      title: 'in context',
      items: [
        cell('group in a FormField', () =>
          h('div', { style: 'width:320px' }, [
            h(DsFormField, { label: 'Notify on', help: 'Choose at least one.' }, () =>
              col([
                h(DsCheckbox, { indeterminate: true, label: 'All events' }),
                h('div', { style: 'padding-left:24px;display:flex;flex-direction:column;gap:8px' }, [
                  h(DsCheckbox, { modelValue: true, label: 'Request created' }),
                  h(DsCheckbox, { modelValue: true, label: 'Status changed' }),
                  h(DsCheckbox, { label: 'New comment' }),
                ]),
              ])
            ),
          ])
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use a checkbox for choices that are saved with a Save button.',
      'Write labels as positive statements ("Notify requester", not "Don’t notify").',
      'Stack options vertically, 8px apart.',
    ],
    dont: [
      'Don’t use a checkbox for a setting that takes effect immediately; use a Switch.',
      'Don’t add sizes; one 16px box everywhere.',
      'Don’t use a checkbox for one-of-many choices; use Radio.',
    ],
  },
  migration: [
    { from: '<MCheckbox> · <FlotoCheckbox>', to: '<Checkbox>', count: usesOf('MCheckbox') + usesOf('FlotoCheckbox') },
    { from: '<MCheckboxGroup> · <FlotoCheckboxGroup>', to: '<FormField> + Checkbox list', count: usesOf('MCheckboxGroup') + usesOf('FlotoCheckboxGroup') },
    { from: 'size="sm"', to: 'removed (one size)', count: used('MCheckbox', 'size', ['sm']) },
  ],
}
