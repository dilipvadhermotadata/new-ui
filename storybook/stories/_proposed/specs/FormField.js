/**
 * Suggested: FormField. Replaces FlotoFormItem, FlotoFormItemReadOnly,
 * FlotoForm, MFormItem and MForm.
 */
import { h } from 'vue'
import DsFormField from '../DsFormField.vue'
import DsTextField from '../DsTextField.vue'
import DsSelect from '../DsSelect.vue'
import DsDatePicker from '../DsDatePicker.vue'
import DsButton from '../DsButton.vue'
import { used, usesOf, cell, col, row, usesOfAll, today } from '../helpers'

const PRIORITY = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'urgent', label: 'Urgent' }]
const field = (props, control, width = 280) => () => h('div', { style: `width:${width}px` }, [h(DsFormField, props, () => control())])
const input = (p = {}) => () => h(DsTextField, { placeholder: 'e.g. Laptop not booting', ...p })
const ro = (label, value) => h(DsFormField, { label, value, readOnly: true, layout: 'horizontal' })

// Today: FlotoFormItem inside a FlotoForm (it needs the form for validation).
const ff = (props, formProps = {}, width = 300) => () =>
  h('div', { style: `width:${width}px` }, [
    today('FlotoForm', { showNotification: false, ...formProps }, () => today('FlotoFormItem', { modelValue: '', label: 'Subject', placeholder: 'e.g. Laptop not booting', ...props })(), { submit: () => h('span') })(),
  ])
const roToday = (label, value) => today('FlotoFormItemReadOnly', { label }, value)

export default {
  id: 'FormField',
  group: 'Forms',
  component: 'DsFormField',
  replaces: ['FlotoFormItem', 'FlotoFormItemReadOnly', 'FlotoForm', 'MFormItem', 'MForm', 'VForm', 'VField'],
  title: 'FormField',
  summary:
    'The frame around every control, with the product’s label look (12px grey, above the control): label, required or optional marker, help text and error message, in a fixed order and spacing. It wraps any control (TextField, Select, DatePicker, Checkbox group) instead of drawing the input itself, so one field API covers the whole product.',
  before: `FlotoFormItem is used ${usesOf('FlotoFormItem').toLocaleString('en-US')} times and draws the label AND the input (40+ props: type, rows, precision, min, max, autocomplete …) · labelCol / wrapperCol grids · hideMessage · FlotoFormItemReadOnly (${usesOf('FlotoFormItemReadOnly')}) for details`,
  after: '1 wrapper · 5 props for the frame · control passed in the slot · read-only as a layout option',
  api: [
    { prop: 'label', values: 'string', default: '—', note: 'Always visible, above the control. Sentence case, no colon.' },
    { prop: 'required / optional', values: 'boolean', default: 'false', note: 'Mark required fields with a red *. If most fields are required, mark the few optional ones instead.' },
    { prop: 'help', values: 'string', default: '—', note: 'One line under the control. Replaced by the error while there is one.' },
    { prop: 'error', values: 'string', default: '—', note: 'Validation message from the form; also sets the control to invalid. Says how to fix it.' },
    { prop: 'layout', values: 'vertical · horizontal', default: 'vertical', note: 'Forms are always vertical. horizontal only for read-only details (label | value).' },
    { prop: 'readOnly + value', values: 'boolean · string', default: 'false', note: 'Shows the value as text (replaces FlotoFormItemReadOnly).' },
    { prop: 'default slot', values: 'control', default: '—', note: 'Any Ds control. Validation rules stay in the form (vee-validate), not in the field.' },
  ],
  useCases: [
    {
      title: 'Required text field',
      where: 'Subject, name, email in every create form',
      today: ff({ rules: 'required' }),
      todayNote: 'Label above, red * from the validation rule, and the input drawn by the field itself.',
      suggested: field({ label: 'Subject', required: true }, input()),
      same: true,
      change: 'Looks the same; in code the field no longer draws the input, a TextField sits inside it.',
      count: usesOf('FlotoFormItem'),
    },
    {
      title: 'Field with an error',
      where: 'After the user saves with a missing value',
      today: ff({ rules: 'required', immediate: true }),
      todayNote: 'Red border and a generic message ("Subject is required").',
      suggested: field({ label: 'Subject', required: true, error: 'Enter a subject.' }, input({ invalid: true, placeholder: '' })),
      change: 'Same red border; the message says how to fix it.',
      count: used('FlotoFormItem', 'rules', ['required', 'required|nonzero', 'required|subject', 'required|short_text', 'required|max:100', 'required|max:4000']),
    },
    {
      title: 'Field with a hint',
      where: 'Fields that need a short explanation',
      today: ff({ placeholder: 'A short summary the requester will see' }),
      todayNote: 'No hint line; hints are written as placeholder text, which disappears when typing.',
      suggested: field({ label: 'Subject', required: true, help: 'A short summary the requester will see.' }, input()),
      change: 'One help line under the control, replaced by the error when there is one.',
    },
    {
      title: 'Error without a message',
      where: 'Compact forms and tables',
      today: ff({ rules: 'required', immediate: true, hideMessage: true }),
      todayNote: 'Only a red border; nothing says what is wrong.',
      suggested: field({ label: 'Subject', required: true, error: 'Enter a subject.' }, input({ invalid: true, placeholder: '' })),
      change: 'The message is always shown.',
      count: used('FlotoFormItem', 'hideMessage', ['true']),
    },
    {
      title: 'Label beside the field',
      where: 'Some settings forms',
      today: ff({ labelCol: { span: 8 }, wrapperCol: { span: 16 } }, { layout: 'horizontal' }, 420),
      todayNote: 'Label in a grid column to the left; the column widths differ per form.',
      suggested: field({ label: 'Subject' }, input(), 300),
      change: 'Editable forms always put the label above the control; side by side is kept for read-only details.',
      count: used('FlotoFormItem', 'labelCol', ['(dynamic)']) + used('FlotoFormItem', 'wrapperCol', ['(dynamic)']),
    },
    {
      title: 'Long text field',
      where: 'Description, resolution, reason',
      today: ff({ label: 'Description', type: 'textarea', rows: 3, placeholder: 'What happened?' }),
      todayNote: 'The field draws its own multi-line box; no character count.',
      suggested: field({ label: 'Description' }, () => h(DsTextField, { type: 'textarea', rows: 3, maxlength: 4000, placeholder: 'What happened?' })),
      change: 'A multi-line TextField inside the field, with a character count.',
      count: used('FlotoFormItem', 'type', ['textarea']),
    },
    {
      title: 'Read-only details',
      where: 'Request, asset and user detail panels',
      today: () => col([roToday('Requester', 'Priya Shah')(), roToday('Department', 'Finance')()], 6, 320),
      todayNote: 'A separate read-only component, label and value side by side.',
      suggested: () => col([ro('Requester', 'Priya Shah'), ro('Department', 'Finance')], 10, 320),
      same: true,
      change: 'Looks the same; it is the same field component with a read-only setting.',
      count: usesOf('FlotoFormItemReadOnly'),
    },
  ],
  sections: [
    {
      title: 'anatomy',
      hint: 'label · control · help or error',
      items: [
        cell('label + control', field({ label: 'Subject' }, input())),
        cell('required', field({ label: 'Subject', required: true }, input())),
        cell('optional', field({ label: 'Reference number', optional: true }, input({ placeholder: '' }))),
        cell('help', field({ label: 'Subject', required: true, help: 'A short summary the requester will see.' }, input())),
        cell('error', field({ label: 'Subject', required: true, error: 'Enter a subject.' }, input({ invalid: true, placeholder: '' }))),
      ],
    },
    {
      title: 'any control in the slot',
      items: [
        cell('Select', field({ label: 'Priority', required: true }, () => h(DsSelect, { options: PRIORITY, modelValue: 'high' }))),
        cell('DatePicker', field({ label: 'Due date', help: 'Calculated from the SLA if empty.' }, () => h(DsDatePicker, { label: 'Due date', modelValue: '12 Dec 2026, 18:00', mode: 'datetime' }))),
        cell('textarea', field({ label: 'Description' }, () => h(DsTextField, { type: 'textarea', rows: 3, maxlength: 4000, placeholder: 'What happened, and what did you expect?' }))),
      ],
    },
    {
      title: 'read-only details',
      hint: 'layout="horizontal" only here',
      items: [
        cell('details panel', () => col([ro('Requester', 'Priya Shah'), ro('Department', 'Finance'), ro('Location', 'Pune · Floor 4'), ro('Asset', '')], 10, 380)),
      ],
    },
    {
      title: 'in context',
      hint: 'a vertical form: 16px between fields, actions at the bottom',
      items: [
        cell('create request', () =>
          col(
            [
              h(DsFormField, { label: 'Subject', required: true }, () => h(DsTextField, { placeholder: 'e.g. Laptop not booting' })),
              row([
                h('div', { style: 'flex:1' }, [h(DsFormField, { label: 'Priority', required: true }, () => h(DsSelect, { options: PRIORITY, modelValue: 'medium' }))]),
                h('div', { style: 'flex:1' }, [h(DsFormField, { label: 'Due date', optional: true }, () => h(DsDatePicker, { label: 'Due date' }))]),
              ], 12),
              h(DsFormField, { label: 'Description', help: 'Add steps to reproduce if you can.' }, () => h(DsTextField, { type: 'textarea', rows: 3 })),
              row([h(DsButton, { variant: 'primary' }, () => 'Create request'), h(DsButton, { variant: 'secondary' }, () => 'Cancel')]),
            ],
            16,
            460
          )
        ),
      ],
    },
  ],
  guidance: {
    do: [
      'Use one column of fields; put two short related fields (Priority, Due date) side by side at most.',
      'Write errors that say how to fix it: "Enter a subject", not "Invalid".',
      'Validate on blur and on submit; move focus to the first error on submit.',
      'Keep 16px between fields and 4px between label, control and message.',
    ],
    dont: [
      'Don’t pass input props (type, rows, precision) to the field; put a TextField in the slot.',
      'Don’t use labelCol / wrapperCol grids for editable forms.',
      'Don’t hide the message (hideMessage); a field with an error must say why.',
      'Don’t use placeholder text as the label.',
    ],
  },
  migration: [
    { from: '<FlotoFormItem label rules> (frame)', to: '<FormField label required error>', count: usesOf('FlotoFormItem') },
    { from: 'FlotoFormItem type / rows / precision / min / max (input props)', to: '<TextField> in the slot', count: used('FlotoFormItem', 'type', ['textarea', 'number', 'text', 'input', 'password', 'email', 'url']) },
    { from: 'rules="required…"', to: 'required (+ rule in the form schema)', count: used('FlotoFormItem', 'rules', ['required', 'required|nonzero', 'required|subject', 'required|short_text', 'required|max:100', 'required|max:4000']) },
    { from: 'labelCol / wrapperCol · hideMessage', to: 'removed (vertical layout, message always shown)', count: used('FlotoFormItem', 'labelCol', ['(dynamic)']) + used('FlotoFormItem', 'wrapperCol', ['(dynamic)']) + used('FlotoFormItem', 'hideMessage', ['true']) },
    { from: '<FlotoFormItemReadOnly>', to: '<FormField read-only layout="horizontal">', count: usesOf('FlotoFormItemReadOnly') },
    { from: '<FlotoForm> · <MForm> · <MFormItem>', to: '<form> + FormField (validation in the form logic)', count: usesOf('FlotoForm') + usesOf('MForm') + usesOf('MFormItem') },
    { from: '<VForm> · <VField> (vee-validate used directly)', to: '<FormField> (validation built in)', count: usesOfAll(['VForm', 'VField']) },
  ],
}
